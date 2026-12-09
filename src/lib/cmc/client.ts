import "server-only";
import type { CmcEnvelope, CmcStatus } from "./types";
import snapshotStore from "@/data/snapshot.json";

/**
 * Server-only CoinMarketCap Pro API client.
 *
 * - Auth via the documented `X-CMC_PRO_API_KEY` header; the key never reaches the browser.
 * - Responses are cached in Next's data cache (`next.revalidate`) so many visitors share one
 *   upstream call. That matters: the account behind the demo is on the Basic plan (15k credits/mo).
 * - Every call returns a "receipt" (endpoint, params, credits, CMC timestamp, cache state) that the
 *   UI renders as visible evidence of the real API call.
 * - If CMC is unreachable or the credit cap is hit, a request falls back to a captured snapshot of the
 *   same request (real CMC data, captured by `npm run snapshot`) and is labelled SNAPSHOT in the UI.
 */

export const CMC_BASE_URL = "https://pro-api.coinmarketcap.com";
const TIMEOUT_MS = 12_000;

export type ReceiptSource = "live" | "cache" | "snapshot";

export interface ApiReceipt {
  endpoint: string;
  params: Record<string, string>;
  /** Request as a judge could reproduce it (no key). */
  requestLine: string;
  httpStatus: number | null;
  creditCount: number;
  /** Timestamp CMC stamped on the response. */
  cmcTimestamp: string | null;
  cmcElapsedMs: number | null;
  source: ReceiptSource;
  fallbackReason?: string;
  servedAt: string;
}

export interface CmcResult<T> {
  data: T;
  status: CmcStatus;
  receipt: ApiReceipt;
}

export class CmcError extends Error {
  constructor(
    message: string,
    public readonly httpStatus: number | null,
    public readonly cmcCode: string | null,
    public readonly endpoint: string,
  ) {
    super(message);
    this.name = "CmcError";
  }

  /** Human explanation for the error codes CMC documents. */
  get hint(): string {
    switch (this.cmcCode) {
      case "1001":
      case "1002":
        return "API key missing or invalid. Set CMC_API_KEY on the server.";
      case "1006":
        return "This endpoint is not included in the API key's plan.";
      case "1008":
        return "Per-minute rate limit reached. Retrying in a minute will work.";
      case "1009":
      case "1010":
        return "Daily or monthly credit cap reached.";
      default:
        return this.message;
    }
  }
}

type Params = Record<string, string | number | undefined>;

function cleanParams(params: Params): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "") continue;
    out[k] = String(v);
  }
  return out;
}

export function snapshotKey(endpoint: string, params: Record<string, string>): string {
  const qs = new URLSearchParams(Object.entries(params).sort(([a], [b]) => a.localeCompare(b))).toString();
  return qs ? `${endpoint}?${qs}` : endpoint;
}

const snapshots = snapshotStore as unknown as Record<string, { capturedAt: string; body: CmcEnvelope<unknown> }>;

export function hasApiKey(): boolean {
  return Boolean(process.env.CMC_API_KEY && process.env.CMC_API_KEY.trim());
}

export async function cmcGet<T>(
  endpoint: string,
  rawParams: Params = {},
  opts: { revalidate: number },
): Promise<CmcResult<T>> {
  const params = cleanParams(rawParams);
  const key = snapshotKey(endpoint, params);
  const requestLine = `GET ${CMC_BASE_URL}${key}`;
  const servedAt = new Date().toISOString();

  try {
    const apiKey = process.env.CMC_API_KEY?.trim();
    if (!apiKey) throw new CmcError("CMC_API_KEY is not configured", null, "1002", endpoint);

    const url = `${CMC_BASE_URL}${key}`;
    const res = await fetch(url, {
      headers: { "X-CMC_PRO_API_KEY": apiKey, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: opts.revalidate, tags: ["cmc"] },
    });

    let body: CmcEnvelope<T> | null = null;
    try {
      body = (await res.json()) as CmcEnvelope<T>;
    } catch {
      body = null;
    }

    const code = body?.status ? String(body.status.error_code) : null;
    if (!res.ok || !body || (code !== null && code !== "0")) {
      throw new CmcError(
        body?.status?.error_message || `HTTP ${res.status}`,
        res.status,
        code,
        endpoint,
      );
    }

    if (process.env.CMC_SNAPSHOT_RECORD === "1") await recordSnapshot(key, body);

    const cmcTs = body.status.timestamp ?? null;
    // A response stamped well before this request came out of the shared data cache.
    const ageMs = cmcTs ? Date.now() - Date.parse(cmcTs) : 0;
    return {
      data: body.data,
      status: body.status,
      receipt: {
        endpoint,
        params,
        requestLine,
        httpStatus: res.status,
        creditCount: body.status.credit_count ?? 0,
        cmcTimestamp: cmcTs,
        cmcElapsedMs: body.status.elapsed ?? null,
        source: ageMs > 10_000 ? "cache" : "live",
        servedAt,
      },
    };
  } catch (err) {
    const error =
      err instanceof CmcError
        ? err
        : new CmcError(err instanceof Error ? err.message : "Network error", null, null, endpoint);
    const snap = snapshots[key];
    if (snap) {
      return {
        data: snap.body.data as T,
        status: snap.body.status,
        receipt: {
          endpoint,
          params,
          requestLine,
          httpStatus: null,
          creditCount: 0,
          cmcTimestamp: snap.body.status.timestamp ?? snap.capturedAt,
          cmcElapsedMs: snap.body.status.elapsed ?? null,
          source: "snapshot",
          fallbackReason: error.hint,
          servedAt,
        },
      };
    }
    throw error;
  }
}

/**
 * Dev-only: append a successful response to .snapshot-recording.json so `npm run snapshot`
 * can build the fallback store from real calls. Never enabled in production.
 */
async function recordSnapshot(key: string, body: CmcEnvelope<unknown>) {
  const { readFile, writeFile } = await import("node:fs/promises");
  const file = `${process.cwd()}/.snapshot-recording.json`;
  let store: Record<string, unknown> = {};
  try {
    store = JSON.parse(await readFile(file, "utf8"));
  } catch {}
  store[key] = { capturedAt: new Date().toISOString(), body: slim(body) };
  await writeFile(file, JSON.stringify(store));
}

/** Drop fields ASSAY never reads so the snapshot stays small. */
function slim(body: CmcEnvelope<unknown>): CmcEnvelope<unknown> {
  const data = body.data as Record<string, unknown>;
  if (data && typeof data === "object" && !Array.isArray(data) && Object.values(data).every((v) => v && typeof v === "object" && "quotes" in (v as object) && "id" in (v as object))) {
    const out: Record<string, unknown> = {};
    for (const [id, series] of Object.entries(data as Record<string, { id: number; name: string; symbol: string; quotes: Array<{ timestamp: string; quote: { USD: { price: number } } }> }>)) {
      out[id] = {
        id: series.id,
        name: series.name,
        symbol: series.symbol,
        quotes: series.quotes.map((q) => ({ timestamp: q.timestamp, quote: { USD: { price: q.quote?.USD?.price ?? null } } })),
      };
    }
    return { ...body, data: out };
  }
  return body;
}
