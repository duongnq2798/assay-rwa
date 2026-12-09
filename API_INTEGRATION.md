# API integration

ASSAY calls the CoinMarketCap Pro API from the server only (`src/lib/cmc/client.ts`). Base URL `https://pro-api.coinmarketcap.com`, auth header `X-CMC_PRO_API_KEY`, key read from the `CMC_API_KEY` environment variable. The key never reaches the browser and is not in the repository (`.env*` is git-ignored; `.env.example` holds a placeholder).

Every response the app renders carries a **receipt**: endpoint, parameters, HTTP status, `status.credit_count`, `status.timestamp` and whether it was live, served from the shared cache, or a snapshot. The receipts panel sits at the bottom of every page. `/api/scan` and `/api/asset/<slug>` include the same receipts in JSON.

## Endpoints used

| # | Endpoint | Used for | Params ASSAY sends | Cache | Credits seen |
|---|---|---|---|---|---|
| 1 | `GET /v5/real-world-assets/assets/list` | The universe: top 100 assets by tokenized market cap | `limit=100&sort=tokenized_market_cap&sort_dir=desc` | 10 min | 1 |
| 2 | `GET /v5/real-world-assets/quotes/latest` | Every wrapper token per asset: issuer, price, mcap, volume, CMC average, tradfi venues | `rwa_id=<100 ids>&skip_invalid=true` (scanner) or `rwa_slug=<slug>` (asset page) | 5 min | 1 |
| 3 | `GET /v5/real-world-assets/quotes/historical` | Hourly CMC average tokenized price, 7 days: premium baseline and daily σ | `rwa_id=<id>&interval=hourly&count=168` | 60 min | 2 |
| 4 | `GET /v3/cryptocurrency/quotes/historical` | Hourly price of up to 8 wrapper tokens, batched | `id=<crypto_ids>&interval=hourly&count=168&convert=USD` | 60 min | 12 for 8 tokens |
| 5 | `GET /v5/real-world-assets/issuers/list` | Issuer directory and catalogue sizes | `limit=250` | 60 min | 1 |

Explored but not shipped: `/v5/real-world-assets/map` (0 credits, used during research), `/v5/real-world-assets/market-pairs/list` (returned `1006` for this plan, see [CMC_API_FEEDBACK.md](CMC_API_FEEDBACK.md)), `/v1/key/info` (plan check).

### Cost of one visit
- Scanner (home): 3 calls, **3 credits**, shared across all visitors for 5–10 minutes.
- Asset page: 3 calls, **~15 credits** (mostly history), shared for an hour.

The account behind the demo reported Basic limits (15,000 credits/month, 50 requests/minute) on the build day, so the cache windows were sized for that budget.

## Real request and response

Request, as the receipts panel prints it (the key goes in a header and is never shown):
```
GET https://pro-api.coinmarketcap.com/v5/real-world-assets/quotes/latest?symbol=GOLD,NVDA,TSLA
X-CMC_PRO_API_KEY: ••••
```

Response (2026-12-09, trimmed to the first asset and three tokens; full file: [`docs/evidence/rwa_quotes_sample.json`](docs/evidence/rwa_quotes_sample.json)):
```json
{
  "data": { "rwa_assets": [ {
    "name": "Gold", "symbol": "GOLD", "slug": "gold", "rwa_id": 1, "asset_type": "commodity",
    "average_tokenized_price": 3754.2664244979132,
    "tokenized_market_cap": 4576018436.881428,
    "tokenized_volume_24h": 338188116.1056228,
    "last_updated": "2026-12-09T09:06:13.208Z",
    "tokens": [
      { "symbol": "PAXG", "price": 3752.66, "crypto_id": 4705, "issuer_name": "Paxos",
        "market_cap": 1657311064.85, "volume_24h": 103800677.13 },
      { "symbol": "XAUt", "price": 3755.77, "crypto_id": 5176, "issuer_name": "Tether Holdings",
        "market_cap": 2814663626.67, "volume_24h": 232585040.51 },
      { "symbol": "CGO",  "price": 121.37,  "crypto_id": 20245, "issuer_name": "Comtech Gold",
        "market_cap": 17113166.38, "volume_24h": 783255.75 }
    ],
    "tradfi_markets": []
  } ] },
  "status": { "timestamp": "2026-12-09T09:07:04.097Z", "error_code": "0", "error_message": "",
              "elapsed": 10, "credit_count": 1 }
}
```

The code that makes the call (`src/lib/cmc/client.ts`, abridged):
```ts
const res = await fetch(`${CMC_BASE_URL}${endpoint}?${qs}`, {
  headers: { "X-CMC_PRO_API_KEY": apiKey, Accept: "application/json" },
  signal: AbortSignal.timeout(12_000),
  next: { revalidate: opts.revalidate, tags: ["cmc"] },
});
```

Other captured responses: [`hist_rwa.json`](docs/evidence/hist_rwa.json), [`hist_tokens.json`](docs/evidence/hist_tokens.json), [`rwa_list.json`](docs/evidence/rwa_list.json), [`rwa_issuers.json`](docs/evidence/rwa_issuers.json), [`rwa_map.json`](docs/evidence/rwa_map.json), [`pairs_nvda.json`](docs/evidence/pairs_nvda.json) (the 1006 error), [`key_info.json`](docs/evidence/key_info.json).

## From response to product

| Raw fields | Transformation (`src/lib/assay/analytics.ts`) | What the user sees |
|---|---|---|
| `tokens[].price`, `volume_24h` | Unit detection (31.1035 g/oz, ×10…), then a volume-weighted median, measured leave-one-out | Each wrapper's premium/discount in bps against the other wrappers |
| `tokens[].issuer_name` | Filter out `NA (Derivatives)`; keep its price as an independent mark | Derivatives mark and spot-vs-mark gap |
| Normalized prices | Max − min among wrappers with ≥ $50k volume | **Spread**, the scanner's sort key |
| Price, volume, market cap | Tracking 40 + liquidity 35 + size 15 + data 10 | **A–F grade** per wrapper |
| `tokens[].market_cap` by issuer | Herfindahl–Hirschman index | Issuer concentration |
| RWA hourly average + token hourly prices | Hour-aligned premium series; mean, σ, max, share within ±25 bps, weekday vs weekend | **"Does the gap persist?"** chart and stats |
| RWA hourly average | σ_daily = stdev(hourly log returns) × √24 | Square-root impact in the **wrapper picker** |
| Same, across 100 assets | Per-issuer median \|deviation\|, share within ±25 bps, disconnected/unpriced counts | **Issuer report card** |

Raw API output shows a list of prices. ASSAY turns the list into a judgement: which token to hold, which one is mispriced, and which issuer carries the market.

## Caching, limits, errors

- **Shared cache.** `fetch(..., { next: { revalidate } })` stores responses in Next's data cache, so concurrent visitors share one upstream call. Windows are listed in the endpoint table.
- **Batching.** One `quotes/latest` call covers 100 assets; one `/v3` history call covers 8 tokens.
- **Timeouts.** 12 s via `AbortSignal.timeout`.
- **Error mapping.** CMC codes are mapped to readable hints (`1002` missing key, `1006` not in plan, `1008` per-minute rate limit, `1009`/`1010` credit cap) and shown on the page. Nothing is replaced with made-up numbers.
- **Labelled fallback.** If a call fails and a snapshot of *that exact request* exists (`src/data/snapshot.json`, captured from real responses by `npm run snapshot`), the page serves it, the header pill switches to **Snapshot**, and the receipt shows `snapshot` plus the failure reason. Snapshots cover the scanner and the top assets.
- **Partial failure.** If history fails, the rest of the asset page still renders, with a notice in the history section.

## Security

- The key is server-only (`import "server-only"` in the client module), read from an environment variable, sent only as a header, and never logged or echoed. Receipts print `••••`.
- Slugs are validated against `^[0-9a-z-]{1,80}$` before they reach the API.
- No secrets in git: verified with `git grep` for the key prefix before every push.
