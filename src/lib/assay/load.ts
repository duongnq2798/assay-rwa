import "server-only";
import { CmcError, type ApiReceipt } from "../cmc/client";
import { getIssuers, getRwaHistory, getRwaList, getRwaQuotes, getRwaQuotesBySlug, getTokenHistory } from "../cmc/rwa";
import type { RwaIssuer } from "../cmc/types";
import {
  assayAsset,
  dailySigmaFromHourly,
  issuerLeaderboard,
  premiumHistory,
  type AssetAssay,
  type IssuerRow,
  type PremiumStats,
} from "./analytics";

export interface LoadError {
  message: string;
  hint: string;
  endpoint: string;
}

function toLoadError(err: unknown): LoadError {
  if (err instanceof CmcError) return { message: err.message, hint: err.hint, endpoint: err.endpoint };
  return { message: err instanceof Error ? err.message : String(err), hint: "Unexpected error", endpoint: "" };
}

export interface ScanResult {
  assays: AssetAssay[];
  issuers: IssuerRow[];
  issuerDirectory: RwaIssuer[];
  universeSize: number;
  receipts: ApiReceipt[];
  generatedAt: string;
}

/**
 * Scanner: top 100 tokenized assets by tokenized market cap, assayed in 2 credits
 * (one list call + one batched quotes call), plus the issuer directory (1 credit, hourly).
 */
export async function loadScan(): Promise<{ ok: true; value: ScanResult } | { ok: false; error: LoadError }> {
  try {
    const list = await getRwaList(100);
    const ids = list.data.rwa_assets
      .filter((a) => a.has_tokens && typeof a.rwa_id === "number")
      .map((a) => a.rwa_id as number);
    const [quotes, issuers] = await Promise.all([getRwaQuotes(ids), getIssuers().catch(() => null)]);
    const assays = quotes.data.rwa_assets.map(assayAsset);
    const receipts = [list.receipt, quotes.receipt];
    if (issuers) receipts.push(issuers.receipt);
    return {
      ok: true,
      value: {
        assays,
        issuers: issuerLeaderboard(assays),
        issuerDirectory: issuers?.data.issuers ?? [],
        universeSize: list.data.total_size,
        receipts,
        generatedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return { ok: false, error: toLoadError(err) };
  }
}

export interface AssetDetail {
  assay: AssetAssay;
  history: PremiumStats[];
  averageSeries: Array<{ t: string; price: number }>;
  sigmaDaily: number | null;
  historyError: LoadError | null;
  receipts: ApiReceipt[];
}

const HISTORY_HOURS = 168;
const MAX_HISTORY_WRAPPERS = 8;

export async function loadAsset(
  slug: string,
): Promise<{ ok: true; value: AssetDetail } | { ok: false; error: LoadError; notFound?: boolean }> {
  if (!/^[0-9a-z-]{1,80}$/.test(slug)) return { ok: false, notFound: true, error: { message: "Invalid slug", hint: "", endpoint: "" } };
  try {
    const quotes = await getRwaQuotesBySlug(slug);
    const raw = quotes.data.rwa_assets[0];
    if (!raw) return { ok: false, notFound: true, error: { message: "Unknown asset", hint: "", endpoint: "" } };
    const assay = assayAsset(raw);
    const receipts: ApiReceipt[] = [quotes.receipt];

    // History for the largest holdable wrappers (batched into one token-history call).
    const tracked = assay.wrappers
      .filter((w) => w.role === "wrapper")
      .sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))
      .slice(0, MAX_HISTORY_WRAPPERS);

    let history: PremiumStats[] = [];
    let averageSeries: AssetDetail["averageSeries"] = [];
    let sigmaDaily: number | null = null;
    let historyError: LoadError | null = null;
    try {
      const [avg, tok] = await Promise.all([
        getRwaHistory(assay.rwaId, HISTORY_HOURS),
        tracked.length ? getTokenHistory(tracked.map((w) => w.cryptoId), HISTORY_HOURS) : Promise.resolve(null),
      ]);
      receipts.push(avg.receipt);
      if (tok) receipts.push(tok.receipt);
      const avgPoints = (avg.data.rwa_assets[0]?.quotes ?? [])
        .filter((q) => q.convert_symbol === "USD" || q.convert_id === 2781)
        .map((q) => ({ timestamp: q.timestamp, price: q.average_tokenized_price }));
      averageSeries = avgPoints.filter((p) => p.price !== null).map((p) => ({ t: p.timestamp, price: p.price as number }));
      sigmaDaily = dailySigmaFromHourly(avgPoints.map((p) => p.price));
      if (tok) {
        history = tracked
          .map((w) => {
            const series = tok.data[String(w.cryptoId)]?.quotes ?? [];
            return premiumHistory(
              avgPoints,
              { cryptoId: w.cryptoId, symbol: w.symbol, issuerName: w.issuerName, unitFactor: w.unitFactor },
              series.map((q) => ({ timestamp: q.timestamp, price: q.quote?.USD?.price ?? null })),
            );
          })
          .filter((h) => h.points.length > 0);
      }
    } catch (err) {
      historyError = toLoadError(err);
    }

    return { ok: true, value: { assay, history, averageSeries, sigmaDaily, historyError, receipts } };
  } catch (err) {
    return { ok: false, error: toLoadError(err) };
  }
}
