import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cmcGet, CmcError, snapshotKey } from "./client";

const okBody = {
  data: { hello: "world" },
  status: { timestamp: new Date().toISOString(), error_code: "0", error_message: "", elapsed: 7, credit_count: 1 },
};

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("cmcGet", () => {
  beforeEach(() => {
    process.env.CMC_API_KEY = "test-key";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the key as a header, never in the URL, and returns a live receipt", async () => {
    const fetchMock = mockFetch(200, okBody);
    const res = await cmcGet<{ hello: string }>("/v5/test", { b: 2, a: 1, empty: "" }, { revalidate: 60 });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://pro-api.coinmarketcap.com/v5/test?a=1&b=2");
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["X-CMC_PRO_API_KEY"]).toBe("test-key");
    expect(res.data.hello).toBe("world");
    expect(res.receipt).toMatchObject({ source: "live", creditCount: 1, httpStatus: 200 });
    expect(res.receipt.requestLine).not.toContain("test-key");
  });

  it("accepts numeric error_code 0 (v3 style)", async () => {
    mockFetch(200, { ...okBody, status: { ...okBody.status, error_code: 0, error_message: null } });
    await expect(cmcGet("/v3/test", {}, { revalidate: 60 })).resolves.toBeTruthy();
  });

  it("maps CMC error codes to readable hints", async () => {
    mockFetch(403, { status: { error_code: "1006", error_message: "Your API Key subscription plan doesn't support this endpoint.", credit_count: 0 } });
    const err = await cmcGet("/v5/not-in-plan", {}, { revalidate: 60 }).catch((e) => e);
    expect(err).toBeInstanceOf(CmcError);
    expect(err.cmcCode).toBe("1006");
    expect(err.hint).toMatch(/not included/);
  });

  it("fails clearly when the key is missing", async () => {
    delete process.env.CMC_API_KEY;
    mockFetch(200, okBody);
    const err = await cmcGet("/v5/none", {}, { revalidate: 60 }).catch((e) => e);
    expect(err.cmcCode).toBe("1002");
  });

  it("falls back to a labelled snapshot of the same request when CMC fails", async () => {
    mockFetch(429, { status: { error_code: "1008", error_message: "rate limit", credit_count: 0 } });
    const res = await cmcGet<{ rwa_assets: Array<{ symbol: string }> }>(
      "/v5/real-world-assets/quotes/latest",
      { rwa_slug: "gold" },
      { revalidate: 60 },
    );
    expect(res.receipt.source).toBe("snapshot");
    expect(res.receipt.fallbackReason).toMatch(/rate limit/i);
    expect(res.receipt.creditCount).toBe(0);
    expect(res.data.rwa_assets[0].symbol).toBe("GOLD");
  });
});

describe("snapshotKey", () => {
  it("sorts params so equivalent requests share a key", () => {
    expect(snapshotKey("/x", { b: "2", a: "1" })).toBe(snapshotKey("/x", { a: "1", b: "2" }));
  });
});
