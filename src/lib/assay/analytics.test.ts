import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/quotes_gold_nvda_tsla_2026-12-09.json";
import {
  assayAsset,
  dailySigmaFromHourly,
  detectUnitFactor,
  gradeFor,
  issuerLeaderboard,
  pickWrapper,
  premiumHistory,
  TROY_OUNCE_GRAMS,
  weightedMedian,
} from "./analytics";
import type { RwaQuoteAsset } from "../cmc/types";

// Real /v5/real-world-assets/quotes/latest response captured 2026-12-09.
const assets = (fixture as unknown as { data: { rwa_assets: RwaQuoteAsset[] } }).data.rwa_assets;
const bySymbol = (s: string) => assets.find((a) => a.symbol === s)!;

describe("weightedMedian", () => {
  it("returns the value where cumulative weight crosses half", () => {
    expect(weightedMedian([{ value: 1, weight: 1 }, { value: 2, weight: 10 }, { value: 3, weight: 1 }])).toBe(2);
  });
  it("falls back to the plain median when all weights are zero", () => {
    expect(weightedMedian([{ value: 1, weight: 0 }, { value: 3, weight: 0 }])).toBe(2);
  });
  it("returns null for no values", () => {
    expect(weightedMedian([])).toBeNull();
  });
});

describe("detectUnitFactor", () => {
  it("keeps same-unit prices", () => {
    expect(detectUnitFactor(101, 100)).toEqual({ factor: 1, note: null });
  });
  it("recognises per-gram gold tokens", () => {
    expect(detectUnitFactor(3754 / TROY_OUNCE_GRAMS, 3754)?.factor).toBeCloseTo(TROY_OUNCE_GRAMS);
  });
  it("returns null when nothing explains the gap", () => {
    expect(detectUnitFactor(1448, 358)).toBeNull();
  });
});

describe("assayAsset on real CMC data", () => {
  const gold = assayAsset(bySymbol("GOLD"));
  const tsla = assayAsset(bySymbol("TSLA"));

  it("normalizes per-gram gold tokens (CGO, VNXAU) instead of flagging a 97% discount", () => {
    const cgo = gold.wrappers.find((w) => w.symbol === "CGO")!;
    expect(cgo.role).toBe("wrapper");
    expect(cgo.unitFactor).toBeCloseTo(TROY_OUNCE_GRAMS);
    expect(Math.abs(cgo.deviationBps!)).toBeLessThan(300);
    expect(gold.normalizedCount).toBeGreaterThanOrEqual(2);
  });

  it("keeps the derivatives token as a reference, not a wrapper", () => {
    expect(gold.derivativeMark).not.toBeNull();
    expect(gold.wrappers.find((w) => w.issuerName.includes("Derivatives"))?.role).toBe("derivative");
  });

  it("flags the Hyperliquid TSLA token priced ~4x the others as an anomaly", () => {
    const hl = tsla.wrappers.find((w) => w.issuerName === "Hyperliquid Assets")!;
    expect(hl.role).toBe("anomaly");
    expect(hl.grade).toBe("F");
  });

  it("marks tokens with null price as no_price", () => {
    expect(tsla.wrappers.find((w) => w.symbol === "TSLA.D")?.role).toBe("no_price");
  });

  it("puts consensus close to CMC's own average", () => {
    expect(Math.abs(gold.consensus! / gold.cmcAverage! - 1)).toBeLessThan(0.01);
    expect(Math.abs(tsla.consensus! / tsla.cmcAverage! - 1)).toBeLessThan(0.01);
  });

  it("measures each wrapper against the others, so the top-volume token is not 0 bps by construction", () => {
    const nvda = assayAsset(bySymbol("NVDA"));
    const top = nvda.wrappers.filter((w) => w.role === "wrapper").sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0))[0];
    expect(top.symbol).toBe("NVDAB");
    expect(Math.abs(top.deviationBps!)).toBeGreaterThan(0.1);
  });

  it("measures spread as dearest / cheapest liquid wrapper, not as a sum of leave-one-out deviations", () => {
    const nvda = assayAsset(bySymbol("NVDA"));
    const px = nvda.wrappers
      .filter((w) => w.role === "wrapper" && (w.volume24h ?? 0) >= 50_000)
      .map((w) => w.normalizedPrice!);
    expect(nvda.dispersionBps!).toBeCloseTo((Math.max(...px) / Math.min(...px) - 1) * 1e4, 6);
  });

  it("computes dispersion and issuer HHI within valid ranges", () => {
    expect(gold.dispersionBps!).toBeGreaterThan(0);
    expect(gold.issuerHhi!).toBeGreaterThan(0);
    expect(gold.issuerHhi!).toBeLessThanOrEqual(10_000);
  });

  it("builds an issuer leaderboard across assets", () => {
    const rows = issuerLeaderboard(assets.map(assayAsset));
    const backed = rows.find((r) => r.issuerName === "Backed Assets")!;
    expect(backed.assets).toBeGreaterThanOrEqual(2);
    expect(rows[0].marketCap).toBeGreaterThanOrEqual(rows[rows.length - 1].marketCap);
  });

  it("ranks wrappers by entry cost and warns on large orders", () => {
    const nvda = assayAsset(bySymbol("NVDA"));
    const picks = pickWrapper(nvda, 5_000_000, 0.02);
    expect(picks.length).toBeGreaterThan(2);
    for (let i = 1; i < picks.length; i++) expect(picks[i].entryCostBps).toBeGreaterThanOrEqual(picks[i - 1].entryCostBps);
    expect(picks.some((p) => p.warning)).toBe(true);
  });
});

describe("grades and history", () => {
  it("maps scores to grades", () => {
    expect(gradeFor(90)).toBe("A");
    expect(gradeFor(10)).toBe("F");
  });

  it("aligns token and average series by hour", () => {
    const avg = [
      { timestamp: "2026-12-07T10:00:00.000Z", price: 100 },
      { timestamp: "2026-12-06T10:00:00.000Z", price: 100 },
    ];
    const tok = [
      { timestamp: "2026-12-07T10:00:00.000Z", price: 100.1 },
      { timestamp: "2026-12-06T10:00:00.000Z", price: 99.5 },
    ];
    const s = premiumHistory(avg, { cryptoId: 1, symbol: "X", issuerName: "I", unitFactor: 1 }, tok);
    expect(s.points).toHaveLength(2);
    expect(s.points[0].bps).toBeCloseTo(10);
    expect(s.weekdayMeanAbsBps).toBeCloseTo(10); // Mon 7 Dec
    expect(s.weekendMeanAbsBps).toBeCloseTo(50); // Sun 6 Dec
  });

  it("computes daily sigma from hourly prices", () => {
    const xs = Array.from({ length: 48 }, (_, i) => 100 * (1 + 0.001 * Math.sin(i)));
    expect(dailySigmaFromHourly(xs)).toBeGreaterThan(0);
    expect(dailySigmaFromHourly([1, 2])).toBeNull();
  });
});
