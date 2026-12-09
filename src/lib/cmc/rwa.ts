import "server-only";
import { cmcGet } from "./client";
import type {
  CryptoHistoricalData,
  RwaHistoricalData,
  RwaIssuersData,
  RwaListData,
  RwaQuotesData,
} from "./types";

/**
 * The CMC endpoints ASSAY uses, each with its cache window and why.
 * Credit costs are from the official docs and were confirmed by `status.credit_count`.
 */

/** Ranked universe of tokenized assets. 1 credit per 250 assets. */
export function getRwaList(limit = 100) {
  return cmcGet<RwaListData>(
    "/v5/real-world-assets/assets/list",
    { limit, sort: "tokenized_market_cap", sort_dir: "desc" },
    { revalidate: 600 },
  );
}

/**
 * Every wrapper token for each asset, with issuer, price, market cap and volume.
 * Batched: up to 100 assets in one request still costs 1 credit (1 per 250 assets).
 */
export function getRwaQuotes(rwaIds: number[]) {
  return cmcGet<RwaQuotesData>(
    "/v5/real-world-assets/quotes/latest",
    { rwa_id: rwaIds.join(","), skip_invalid: "true" },
    { revalidate: 300 },
  );
}

export function getRwaQuotesBySlug(slug: string) {
  return cmcGet<RwaQuotesData>(
    "/v5/real-world-assets/quotes/latest",
    { rwa_slug: slug },
    { revalidate: 300 },
  );
}

/** Hourly history of CMC's cross-wrapper average. 1 credit per 100 points. */
export function getRwaHistory(rwaId: number, hours = 168) {
  return cmcGet<RwaHistoricalData>(
    "/v5/real-world-assets/quotes/historical",
    { rwa_id: rwaId, interval: "hourly", count: hours },
    { revalidate: 3600 },
  );
}

/** All issuers CMC tracks with their token counts. 1 credit per request. */
export function getIssuers() {
  return cmcGet<RwaIssuersData>("/v5/real-world-assets/issuers/list", { limit: 250 }, { revalidate: 3600 });
}

/**
 * Hourly history of individual wrapper tokens, batched by crypto_id.
 * 1 credit per 100 data points across all ids.
 */
export function getTokenHistory(cryptoIds: number[], hours = 168) {
  return cmcGet<CryptoHistoricalData>(
    "/v3/cryptocurrency/quotes/historical",
    { id: cryptoIds.join(","), interval: "hourly", count: hours, convert: "USD" },
    { revalidate: 3600 },
  );
}
