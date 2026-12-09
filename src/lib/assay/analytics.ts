/**
 * ASSAY analytics: pure functions, no I/O, unit-tested against real CMC responses.
 *
 * The question this answers: "Several issuers sell me a token for the same real-world asset.
 * Which one actually tracks it, which one can I trade size in, and which one has come loose?"
 */
import type { RwaQuoteAsset, RwaToken } from "../cmc/types";

export const TROY_OUNCE_GRAMS = 31.1034768;
/** Volume below which a wrapper is considered too thin to trade or to set a reference. */
export const LIQUID_VOLUME_USD = 50_000;
/** Raw deviation beyond which we look for a denomination factor or flag an anomaly. */
const SAME_UNIT_TOLERANCE = 0.15;
/** How close price × factor must be to the reference to accept a denomination factor. */
const FACTOR_TOLERANCE = 0.03;

const UNIT_FACTORS: Array<{ factor: number; note: string }> = [
  { factor: TROY_OUNCE_GRAMS, note: "Priced per gram; normalized ×31.1035 to troy ounces" },
  { factor: 1 / TROY_OUNCE_GRAMS, note: "Priced per ounce vs a per-gram reference" },
  { factor: 10, note: "1 token = 1/10 of the underlying; normalized ×10" },
  { factor: 0.1, note: "1 token = 10× the underlying; normalized ÷10" },
  { factor: 100, note: "1 token = 1/100 of the underlying; normalized ×100" },
  { factor: 0.01, note: "1 token = 100× the underlying; normalized ÷100" },
  { factor: 1000, note: "1 token = 1/1000 of the underlying; normalized ×1000" },
  { factor: 0.001, note: "1 token = 1000× the underlying; normalized ÷1000" },
];

export type WrapperRole = "wrapper" | "derivative" | "no_price" | "anomaly";
export type Grade = "A" | "B" | "C" | "D" | "F" | "—";

export interface ScoreParts {
  tracking: number; // 0–40
  liquidity: number; // 0–35
  size: number; // 0–15
  data: number; // 0–10
}

export interface WrapperAssay {
  symbol: string;
  name: string;
  cryptoId: number;
  issuerId: string;
  issuerName: string;
  role: WrapperRole;
  price: number | null;
  /** Price expressed in the underlying's unit (after any denomination factor). */
  normalizedPrice: number | null;
  unitFactor: number;
  unitNote: string | null;
  /** (normalizedPrice / median of the other wrappers − 1) × 10,000. Positive = premium. */
  deviationBps: number | null;
  marketCap: number | null;
  volume24h: number | null;
  /** volume / market cap. */
  turnover: number | null;
  mcapShare: number | null;
  score: number;
  parts: ScoreParts;
  grade: Grade;
  flags: string[];
}

export interface AssetAssay {
  rwaId: number;
  symbol: string;
  name: string;
  slug: string;
  assetType: string;
  lastUpdated: string;
  /** Volume-weighted median of same-unit, non-anomalous wrapper prices. */
  consensus: number | null;
  cmcAverage: number | null;
  /** Price of CMC's "(Derivatives)" token for this asset, when one exists. An independent mark. */
  derivativeMark: number | null;
  derivativeGapBps: number | null;
  wrappers: WrapperAssay[];
  liveWrapperCount: number;
  liquidWrapperCount: number;
  /** Max − min deviation among liquid wrappers: the spread a buyer can be on the wrong side of. */
  dispersionBps: number | null;
  widest: WrapperAssay | null;
  best: WrapperAssay | null;
  /** Herfindahl–Hirschman index (0–10,000) of wrapper market cap by issuer. */
  issuerHhi: number | null;
  topIssuer: { name: string; share: number } | null;
  totalMarketCap: number;
  totalVolume24h: number;
  anomalyCount: number;
  normalizedCount: number;
  tradfiVenues: string[];
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const pos = (x: number | null | undefined): x is number => typeof x === "number" && Number.isFinite(x) && x > 0;

export function weightedMedian(values: Array<{ value: number; weight: number }>): number | null {
  const items = values.filter((v) => Number.isFinite(v.value)).sort((a, b) => a.value - b.value);
  if (items.length === 0) return null;
  const total = items.reduce((s, v) => s + Math.max(v.weight, 0), 0);
  if (total <= 0) {
    const mid = Math.floor(items.length / 2);
    return items.length % 2 ? items[mid].value : (items[mid - 1].value + items[mid].value) / 2;
  }
  let acc = 0;
  for (const item of items) {
    acc += Math.max(item.weight, 0);
    if (acc >= total / 2) return item.value;
  }
  return items[items.length - 1].value;
}

export function isDerivative(token: Pick<RwaToken, "issuer_name" | "name">): boolean {
  return /\(Derivatives\)/i.test(token.issuer_name) || /\(Derivatives\)/i.test(token.name);
}

/** Find the denomination factor that maps `price` onto `reference`, or null. */
export function detectUnitFactor(price: number, reference: number): { factor: number; note: string | null } | null {
  const ratio = price / reference;
  if (Math.abs(ratio - 1) <= SAME_UNIT_TOLERANCE) return { factor: 1, note: null };
  for (const u of UNIT_FACTORS) {
    if (Math.abs(ratio * u.factor - 1) <= FACTOR_TOLERANCE) return u;
  }
  return null;
}

export function scoreWrapper(w: {
  deviationBps: number | null;
  volume24h: number | null;
  marketCap: number | null;
  price: number | null;
}): ScoreParts {
  const dev = w.deviationBps === null ? null : Math.abs(w.deviationBps);
  const tracking = dev === null ? 0 : 40 * clamp01(1 - (dev - 10) / 190);
  const liquidity = pos(w.volume24h) ? 35 * clamp01((Math.log10(w.volume24h) - 4) / (Math.log10(5e7) - 4)) : 0;
  const size = pos(w.marketCap) ? 15 * clamp01((Math.log10(w.marketCap) - 5) / (Math.log10(5e8) - 5)) : 0;
  const present = [w.price, w.volume24h, w.marketCap].filter(pos).length;
  const data = present === 3 ? 10 : present === 2 ? 6 : present === 1 ? 3 : 0;
  return { tracking, liquidity, size, data };
}

export function gradeFor(score: number): Grade {
  if (score >= 80) return "A";
  if (score >= 65) return "B";
  if (score >= 50) return "C";
  if (score >= 35) return "D";
  return "F";
}

export function assayAsset(asset: RwaQuoteAsset): AssetAssay {
  const tokens = asset.tokens ?? [];
  const derivatives = tokens.filter((t) => isDerivative(t) && pos(t.price));
  const derivativeMark = derivatives.length ? derivatives[0].price : null;

  const priced = tokens.filter((t) => !isDerivative(t) && pos(t.price));

  // 1. Seed: volume-weighted median of raw prices (falls back to market cap, then plain median).
  const seed =
    weightedMedian(priced.map((t) => ({ value: t.price as number, weight: t.volume_24h ?? 0 }))) ??
    null;
  const seedRef =
    seed ??
    (pos(asset.average_tokenized_price) ? asset.average_tokenized_price : null) ??
    derivativeMark;

  // 2. Resolve denomination for every priced wrapper against the seed.
  const resolved = new Map<number, { factor: number; note: string | null } | null>();
  for (const t of priced) {
    resolved.set(t.crypto_id, seedRef ? detectUnitFactor(t.price as number, seedRef) : { factor: 1, note: null });
  }

  // 3. Consensus: volume-weighted median of normalized, non-anomalous prices.
  const consensusInputs = priced
    .filter((t) => resolved.get(t.crypto_id))
    .map((t) => {
      const u = resolved.get(t.crypto_id)!;
      return { id: t.crypto_id, value: (t.price as number) * u.factor, weight: t.volume_24h ?? 0 };
    });
  const liquidOnly = (xs: typeof consensusInputs) => {
    const liquid = xs.filter((c) => c.weight >= LIQUID_VOLUME_USD);
    return liquid.length ? liquid : xs;
  };
  const consensus = weightedMedian(liquidOnly(consensusInputs));

  /**
   * Each wrapper is measured against the volume-weighted median of the OTHER wrappers
   * (leave-one-out). Otherwise the highest-volume token sets the median and always scores 0 bps.
   */
  const referenceFor = (id: number): number | null => {
    const others = consensusInputs.filter((c) => c.id !== id);
    return weightedMedian(liquidOnly(others)) ?? consensus;
  };

  const wrapperMcap = tokens
    .filter((t) => !isDerivative(t))
    .reduce((s, t) => s + (pos(t.market_cap) ? t.market_cap : 0), 0);

  const wrappers: WrapperAssay[] = tokens.map((t) => {
    const base = {
      symbol: t.symbol,
      name: t.name,
      cryptoId: t.crypto_id,
      issuerId: t.issuer_id,
      issuerName: t.issuer_name,
      price: pos(t.price) ? t.price : null,
      marketCap: t.market_cap ?? null,
      volume24h: t.volume_24h ?? null,
      turnover: pos(t.market_cap) && pos(t.volume_24h) ? t.volume_24h / t.market_cap : null,
      mcapShare: wrapperMcap > 0 && pos(t.market_cap) && !isDerivative(t) ? t.market_cap / wrapperMcap : null,
    };
    const flags: string[] = [];
    const zeroParts: ScoreParts = { tracking: 0, liquidity: 0, size: 0, data: 0 };

    if (isDerivative(t)) {
      const dev = pos(t.price) && consensus ? ((t.price as number) / consensus - 1) * 1e4 : null;
      return {
        ...base,
        role: "derivative" as const,
        normalizedPrice: base.price,
        unitFactor: 1,
        unitNote: null,
        deviationBps: dev,
        score: 0,
        parts: zeroParts,
        grade: "—" as const,
        flags: ["Derivatives mark, used as an independent reference, not a holdable wrapper"],
      };
    }
    if (!pos(t.price)) {
      flags.push("No live price from CMC");
      return {
        ...base,
        role: "no_price" as const,
        normalizedPrice: null,
        unitFactor: 1,
        unitNote: null,
        deviationBps: null,
        score: 0,
        parts: zeroParts,
        grade: "—" as const,
        flags,
      };
    }
    const unit = resolved.get(t.crypto_id);
    if (!unit || !consensus) {
      const off = consensus ? ((t.price as number) / consensus - 1) * 100 : null;
      flags.push(
        off === null
          ? "Price cannot be checked: no consensus"
          : `Price disconnected: ${off > 0 ? "+" : ""}${off.toFixed(0)}% from consensus, no known denomination explains it. May track a different share class or ratio, or a stale feed`,
      );
      return {
        ...base,
        role: "anomaly" as const,
        normalizedPrice: null,
        unitFactor: 1,
        unitNote: null,
        deviationBps: null,
        score: 0,
        parts: zeroParts,
        grade: "F" as const,
        flags,
      };
    }

    const normalizedPrice = (t.price as number) * unit.factor;
    const reference = referenceFor(t.crypto_id) ?? consensus;
    const deviationBps = (normalizedPrice / reference - 1) * 1e4;
    const parts = scoreWrapper({ deviationBps, volume24h: base.volume24h, marketCap: base.marketCap, price: base.price });
    const score = parts.tracking + parts.liquidity + parts.size + parts.data;
    if (unit.note) flags.push(unit.note);
    if (!pos(base.volume24h)) flags.push("No reported 24h volume");
    else if (base.volume24h < LIQUID_VOLUME_USD) flags.push("Thin: under $50k traded in 24h");
    if (!pos(base.marketCap)) flags.push("No reported market cap");
    if (deviationBps >= 50) flags.push(`Premium: ${deviationBps.toFixed(0)} bps above the other wrappers`);
    if (deviationBps <= -50) flags.push(`Discount: ${Math.abs(deviationBps).toFixed(0)} bps below the other wrappers`);
    return {
      ...base,
      role: "wrapper" as const,
      normalizedPrice,
      unitFactor: unit.factor,
      unitNote: unit.note,
      deviationBps,
      score,
      parts,
      grade: gradeFor(score),
      flags,
    };
  });

  // Disconnected tokens that agree with each other form a second price cluster: two prices for one asset.
  const disconnected = wrappers.filter((w) => w.role === "anomaly" && pos(w.price));
  for (const w of disconnected) {
    const twins = disconnected.filter((o) => o !== w && Math.abs((o.price as number) / (w.price as number) - 1) <= 0.03);
    if (twins.length) {
      w.flags.push(`Agrees with ${twins.map((t) => `${t.symbol} (${t.issuerName})`).join(", ")}: a second price cluster for this asset`);
    }
  }

  const holdable = wrappers.filter((w) => w.role === "wrapper");
  const liquid = holdable.filter((w) => pos(w.volume24h) && w.volume24h >= LIQUID_VOLUME_USD);
  // Spread is measured on normalized prices (dearest ÷ cheapest − 1), not on leave-one-out deviations,
  // which would double-count the gap when only two wrappers are liquid.
  const prices = liquid.map((w) => w.normalizedPrice as number);
  const dispersionBps = prices.length >= 2 ? (Math.max(...prices) / Math.min(...prices) - 1) * 1e4 : null;
  const widest = liquid.length
    ? liquid.reduce((a, b) => (Math.abs(b.deviationBps!) > Math.abs(a.deviationBps!) ? b : a))
    : null;
  const best = holdable.length ? holdable.reduce((a, b) => (b.score > a.score ? b : a)) : null;

  // Issuer concentration over wrapper market cap.
  const byIssuer = new Map<string, number>();
  for (const w of wrappers) {
    if (w.role === "derivative" || !pos(w.marketCap)) continue;
    byIssuer.set(w.issuerName, (byIssuer.get(w.issuerName) ?? 0) + w.marketCap);
  }
  const issuerTotal = [...byIssuer.values()].reduce((s, v) => s + v, 0);
  let issuerHhi: number | null = null;
  let topIssuer: AssetAssay["topIssuer"] = null;
  if (issuerTotal > 0) {
    issuerHhi = 0;
    for (const [name, v] of byIssuer) {
      const share = v / issuerTotal;
      issuerHhi += (share * 100) ** 2;
      if (!topIssuer || share > topIssuer.share) topIssuer = { name, share };
    }
  }

  return {
    rwaId: asset.rwa_id ?? -1,
    symbol: asset.symbol,
    name: asset.name,
    slug: asset.slug,
    assetType: asset.asset_type,
    lastUpdated: asset.last_updated,
    consensus,
    cmcAverage: pos(asset.average_tokenized_price) ? asset.average_tokenized_price : null,
    derivativeMark,
    derivativeGapBps: derivativeMark && consensus ? (consensus / derivativeMark - 1) * 1e4 : null,
    wrappers: wrappers.sort(roleOrder),
    liveWrapperCount: holdable.length,
    liquidWrapperCount: liquid.length,
    dispersionBps,
    widest,
    best,
    issuerHhi,
    topIssuer,
    totalMarketCap: pos(asset.tokenized_market_cap) ? asset.tokenized_market_cap : wrapperMcap,
    totalVolume24h: pos(asset.tokenized_volume_24h) ? asset.tokenized_volume_24h : 0,
    anomalyCount: wrappers.filter((w) => w.role === "anomaly").length,
    normalizedCount: holdable.filter((w) => w.unitFactor !== 1).length,
    tradfiVenues: (asset.tradfi_markets ?? []).map((m) => m.exchange.name),
  };
}

function roleOrder(a: WrapperAssay, b: WrapperAssay): number {
  const rank: Record<WrapperRole, number> = { wrapper: 0, anomaly: 1, no_price: 2, derivative: 3 };
  if (rank[a.role] !== rank[b.role]) return rank[a.role] - rank[b.role];
  return b.score - a.score;
}

/* ------------------------------------------------------------------ */
/* Issuer leaderboard across many assets                               */
/* ------------------------------------------------------------------ */

export interface IssuerRow {
  issuerName: string;
  wrappers: number;
  assets: number;
  marketCap: number;
  volume24h: number;
  /** Median |deviation| of the issuer's liquid wrappers, bps. */
  medianAbsDevBps: number | null;
  /** Share of the issuer's liquid wrappers within ±25 bps of consensus. */
  withinBand: number | null;
  anomalies: number;
  noPrice: number;
}

export function issuerLeaderboard(assays: AssetAssay[]): IssuerRow[] {
  const map = new Map<string, { w: WrapperAssay[]; assets: Set<string> }>();
  for (const a of assays) {
    for (const w of a.wrappers) {
      if (w.role === "derivative") continue;
      const entry = map.get(w.issuerName) ?? { w: [], assets: new Set<string>() };
      entry.w.push(w);
      entry.assets.add(a.symbol);
      map.set(w.issuerName, entry);
    }
  }
  const rows: IssuerRow[] = [];
  for (const [issuerName, { w, assets }] of map) {
    const liquid = w.filter((x) => x.role === "wrapper" && pos(x.volume24h) && x.volume24h >= LIQUID_VOLUME_USD);
    const absDevs = liquid.map((x) => Math.abs(x.deviationBps as number)).sort((a, b) => a - b);
    rows.push({
      issuerName,
      wrappers: w.length,
      assets: assets.size,
      marketCap: w.reduce((s, x) => s + (pos(x.marketCap) ? x.marketCap : 0), 0),
      volume24h: w.reduce((s, x) => s + (pos(x.volume24h) ? x.volume24h : 0), 0),
      medianAbsDevBps: absDevs.length ? absDevs[Math.floor((absDevs.length - 1) / 2)] : null,
      withinBand: absDevs.length ? absDevs.filter((d) => d <= 25).length / absDevs.length : null,
      anomalies: w.filter((x) => x.role === "anomaly").length,
      noPrice: w.filter((x) => x.role === "no_price").length,
    });
  }
  return rows.sort((a, b) => b.marketCap - a.marketCap);
}

/* ------------------------------------------------------------------ */
/* Wrapper picker: which token to buy for a given ticket size          */
/* ------------------------------------------------------------------ */

export interface PickRow {
  wrapper: WrapperAssay;
  participation: number; // order / 24h volume
  impactBps: number;
  entryCostBps: number; // premium paid + impact
  warning: string | null;
}

/**
 * Rank holdable wrappers by estimated all-in entry cost for a buy of `amountUsd`.
 * Impact uses the square-root model: impact ≈ σ_daily × √(order / daily volume).
 * This is an estimate from public aggregates, not an order-book quote, and the UI says so.
 */
export function pickWrapper(assay: AssetAssay, amountUsd: number, sigmaDaily: number): PickRow[] {
  return assay.wrappers
    .filter((w) => w.role === "wrapper" && pos(w.volume24h))
    .map((w) => {
      const participation = amountUsd / (w.volume24h as number);
      const impactBps = sigmaDaily * Math.sqrt(participation) * 1e4;
      const entryCostBps = (w.deviationBps as number) + impactBps;
      const warning =
        participation > 0.25
          ? "Order exceeds 25% of this token's 24h volume"
          : participation > 0.05
            ? "Order is over 5% of 24h volume"
            : null;
      return { wrapper: w, participation, impactBps, entryCostBps, warning };
    })
    .sort((a, b) => a.entryCostBps - b.entryCostBps);
}

/* ------------------------------------------------------------------ */
/* History: premium of each wrapper vs CMC's cross-wrapper average     */
/* ------------------------------------------------------------------ */

export interface PremiumPoint {
  t: string;
  bps: number;
}

export interface PremiumStats {
  cryptoId: number;
  symbol: string;
  issuerName: string;
  points: PremiumPoint[];
  meanBps: number | null;
  stdBps: number | null;
  maxAbsBps: number | null;
  /** Share of hours within ±25 bps of the average. */
  withinBand: number | null;
  weekdayMeanAbsBps: number | null;
  weekendMeanAbsBps: number | null;
}

const hourKey = (iso: string) => iso.slice(0, 13);

export function premiumHistory(
  average: Array<{ timestamp: string; price: number | null }>,
  token: { cryptoId: number; symbol: string; issuerName: string; unitFactor: number },
  tokenSeries: Array<{ timestamp: string; price: number | null }>,
): PremiumStats {
  const avgByHour = new Map<string, number>();
  for (const p of average) if (pos(p.price)) avgByHour.set(hourKey(p.timestamp), p.price);

  const points: PremiumPoint[] = [];
  for (const p of tokenSeries) {
    const ref = avgByHour.get(hourKey(p.timestamp));
    if (!ref || !pos(p.price)) continue;
    points.push({ t: p.timestamp, bps: ((p.price * token.unitFactor) / ref - 1) * 1e4 });
  }
  const n = points.length;
  const mean = n ? points.reduce((s, p) => s + p.bps, 0) / n : null;
  const std = n > 1 && mean !== null ? Math.sqrt(points.reduce((s, p) => s + (p.bps - mean) ** 2, 0) / (n - 1)) : null;
  const abs = points.map((p) => Math.abs(p.bps));
  const isWeekend = (iso: string) => {
    const d = new Date(iso).getUTCDay();
    return d === 0 || d === 6;
  };
  const meanAbs = (xs: PremiumPoint[]) => (xs.length ? xs.reduce((s, p) => s + Math.abs(p.bps), 0) / xs.length : null);
  return {
    ...token,
    points,
    meanBps: mean,
    stdBps: std,
    maxAbsBps: n ? Math.max(...abs) : null,
    withinBand: n ? abs.filter((x) => x <= 25).length / n : null,
    weekdayMeanAbsBps: meanAbs(points.filter((p) => !isWeekend(p.t))),
    weekendMeanAbsBps: meanAbs(points.filter((p) => isWeekend(p.t))),
  };
}

/** Daily volatility (fraction) from an hourly price series: stdev of log returns × √24. */
export function dailySigmaFromHourly(series: Array<number | null>): number | null {
  const xs = series.filter(pos);
  if (xs.length < 12) return null;
  const rets: number[] = [];
  for (let i = 1; i < xs.length; i++) rets.push(Math.log(xs[i] / xs[i - 1]));
  const m = rets.reduce((s, r) => s + r, 0) / rets.length;
  const v = rets.reduce((s, r) => s + (r - m) ** 2, 0) / (rets.length - 1);
  return Math.sqrt(v) * Math.sqrt(24);
}
