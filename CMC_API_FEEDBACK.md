# CMC API feedback

Everything below came up while building ASSAY on 2026-12-09, against the real API with the key used for this project. Each item comes with the evidence we have for it. Raw responses are in [`docs/evidence/`](docs/evidence).

## What the API made possible

- **One batched call covers the whole RWA universe.** `/v5/real-world-assets/quotes/latest` with 100 `rwa_id`s returns every wrapper token for 100 assets (issuer, price, market cap, 24h volume) for **1 credit** (`status.credit_count: 1`). Without this endpoint, a cross-issuer comparison would mean resolving hundreds of token IDs by hand and quoting them one by one. This endpoint is the reason ASSAY exists.
- **The data links issuers to tokens to underlyings.** `tokens[].issuer_id` / `issuer_name` together with `rwa_id` let us build issuer report cards and concentration (HHI) with no third-party mapping.
- **History works for both sides of the comparison.** `/v5/real-world-assets/quotes/historical` gives the cross-wrapper average hourly. `/v3/cryptocurrency/quotes/historical` takes several `id`s per call, so 8 wrappers × 168 hours comes back in one request (12 credits). Lining the two up gives a premium time series for each wrapper.
- **`credit_count` on every response** made it easy to budget a Basic-plan key precisely and to show credits in the UI.
- **`/v5/real-world-assets/map` costs 0 credits** (confirmed: `credit_count: 0`).
- **The derivatives pseudo-token** (`issuer_name: "NA (Derivatives)"`) inside `tokens[]` gives an independent mark next to the spot wrappers. Useful once it is identified (see below).

## Where it got in the way

### 1. RWA market pairs: the docs say Basic, the API says no
The RWA reference lists `/v5/real-world-assets/market-pairs/list` as available on **Basic**. Our call returned:
```json
{"status":{"error_code":"1006","error_message":"Your API Key subscription plan doesn't support this endpoint.","credit_count":0}}
```
(`docs/evidence/pairs_nvda.json`.) We wanted venue-level depth to sharpen the liquidity score; ASSAY falls back to 24h volume and says so on the Method page.

### 2. The hackathon key stayed on Basic limits
The hackathon page promises a Startup-tier upgrade on the registered key. On the submission day, `/v1/key/info` still reported `credit_limit_monthly: 15000` and `rate_limit_minute: 50` (`docs/evidence/key_info.json`). We could not tell whether the upgrade had failed or was still pending. A plan name in `/v1/key/info` would make this obvious.

### 3. `error_code` and `error_message` change type between API versions
- v3 (`/v3/cryptocurrency/quotes/historical`): `"error_code": 0, "error_message": null`
- v5 (`/v5/real-world-assets/*`): `"error_code": "0", "error_message": ""`

Typed clients have to accept `number | string` and `string | null`. ASSAY normalizes with `String(error_code) !== "0"`.

### 4. Tokens of one asset are quoted in different units, with no field saying so
Under `GOLD`, PAXG and XAUt are priced per troy ounce (~$3,750) while CGO and VNXAU are priced per **gram** (~$121). Nothing in `tokens[]` gives the unit or the ratio to the underlying. A naive comparison reports a 97% discount. ASSAY tests known factors (31.1035 g/oz, ×10, ×100, ×1000) and normalizes. **Suggestion:** add `tokens[].underlying_ratio` (or `unit`).

### 5. Tokens priced far from their siblings carry no flag
Examples from 2026-12-09: Hyperliquid's TSLA at **$1,448.76** next to ~$358 for every other TSLA wrapper. Two SNDK wrappers (Ondo, Backpack) agree at ~$690 while the rest sit at ~$86. Two SpaceX wrappers sit at ~4× the others. These may be share-class or ratio differences, or stale feeds, but the response cannot tell them apart. A per-token `last_updated` and a ratio field would resolve most of these.

### 6. No per-token `last_updated` in `tokens[]`
The asset has `last_updated`, and so does `quotes[]`, but each wrapper token does not. Stale-price detection, the most useful safety check for tokenized assets, is therefore impossible from this endpoint alone.

### 7. Unpriced tokens come with no reason
Dinari tokens (e.g. `NVDA.D`, `TSLA.D`) appear with `price: null, market_cap: null, volume_24h: null` and no status. A `status` field (paused, delisted, no market) would tell users whether the token is dead or just quiet.

### 8. The derivatives pseudo-issuer is mixed in with real issuers
`"issuer_name": "NA (Derivatives)"` shows up in `tokens[]` and in `/issuers/list` (336 tokens), side by side with real issuers. We detect it by string match. A boolean `is_derivative`, or a separate `derivatives_mark` field, would be safer.

### 9. Smaller data notes
- `/v5/real-world-assets/assets/list` returned an asset (`HON`) with `rwa_id: null`, so it cannot be passed to the ID-based endpoints.
- `/v5/real-world-assets/map` returned only `stock` and `commodity` types in the top 250 by rank, while `assets/list` includes `etf` (SPY, QQQ, GLD…). We could not confirm whether `map`'s `asset_type` filter covers ETFs.
- The docs disagree on whether `/v1/cryptocurrency/map` costs a credit (endpoint page: no credit; auth guide: always 1). For the RWA map we observed 0.

## What would help developers most
1. A token-level `last_updated` and `underlying_ratio` in `/v5/real-world-assets/quotes/latest`.
2. Docs that match the real plan gating, or market pairs opened to Basic as documented.
3. One status-object schema across v1/v3/v5.
