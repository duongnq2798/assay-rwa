/**
 * Typed models for the CoinMarketCap Pro API responses ASSAY consumes.
 * Shapes were verified against real responses captured on 2026-12-09
 * (see /research and API_INTEGRATION.md). Fields CMC returns as null are typed as nullable.
 */

export interface CmcStatus {
  timestamp: string;
  /** CMC returns 0 (number) on v3 endpoints and "0" (string) on v5 RWA endpoints. */
  error_code: number | string;
  error_message: string | null;
  elapsed: number;
  credit_count: number;
  notice?: string | null;
  total_count?: number;
}

export interface CmcEnvelope<T> {
  data: T;
  status: CmcStatus;
}

export type RwaAssetType =
  | "stock"
  | "commodity"
  | "currency"
  | "government_security"
  | "etf"
  | "real_estate";

export interface RwaUsdQuote {
  symbol: string;
  crypto_id: number;
  average_tokenized_price: number | null;
  tokenized_market_cap: number | null;
  tokenized_volume_24h: number | null;
  last_updated: string;
}

/** /v5/real-world-assets/assets/list → data.rwa_assets[] */
export interface RwaListAsset {
  name: string;
  symbol: string;
  slug: string;
  /** Observed null for at least one asset (HON) on 2026-12-09. */
  rwa_id: number | null;
  asset_type: RwaAssetType;
  rwa_rank: number | null;
  has_tokens: boolean;
  average_tokenized_price: number | null;
  tokenized_market_cap: number | null;
  tokenized_volume_24h: number | null;
  last_updated: string;
  quotes?: RwaUsdQuote[];
}

export interface RwaListData {
  total_size: number;
  has_more: boolean;
  rwa_assets: RwaListAsset[];
}

/** A single on-chain token that wraps an RWA (quotes/latest → tokens[]). */
export interface RwaToken {
  symbol: string;
  name: string;
  price: number | null;
  crypto_id: number;
  issuer_id: string;
  issuer_name: string;
  market_cap: number | null;
  volume_24h: number | null;
}

export interface RwaTradfiMarket {
  exchange: { slug: string; name: string; exchange_id: number };
  ticker: string;
  market_url: string;
}

/** /v5/real-world-assets/quotes/latest → data.rwa_assets[] */
export interface RwaQuoteAsset extends RwaListAsset {
  tokens: RwaToken[];
  tradfi_markets: RwaTradfiMarket[];
}

export interface RwaQuotesData {
  rwa_assets: RwaQuoteAsset[];
}

export interface RwaHistoricalPoint {
  timestamp: string;
  convert_id: number;
  convert_symbol: string;
  average_tokenized_price: number | null;
  tokenized_market_cap: number | null;
  tokenized_volume_24h: number | null;
}

export interface RwaHistoricalData {
  rwa_assets: Array<{
    name: string;
    symbol: string;
    slug: string;
    rwa_id: number;
    asset_type: RwaAssetType;
    has_tokens: boolean;
    quotes: RwaHistoricalPoint[];
  }>;
}

export interface RwaIssuer {
  name: string;
  website: string | null;
  logo: string | null;
  issuer_id: string;
  num_tokens: number;
}

export interface RwaIssuersData {
  issuers: RwaIssuer[];
  total_size: number;
  has_more: boolean;
}

/** /v3/cryptocurrency/quotes/historical → data[id] */
export interface CryptoHistoricalSeries {
  id: number;
  name: string;
  symbol: string;
  quotes: Array<{
    timestamp: string;
    quote: { USD: { price: number | null; volume_24h: number | null; market_cap: number | null; timestamp: string } };
  }>;
}

export type CryptoHistoricalData = Record<string, CryptoHistoricalSeries>;
