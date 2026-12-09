<p align="center"><img src="docs/brand/social-card.png" alt="ASSAY: Same asset. Different price." width="100%"></p>

# ASSAY

**Same asset. Different price.** ASSAY grades every tokenized version of a real-world asset against the others, using live CoinMarketCap RWA data.

- **Live app:** https://assay-rwa.vercel.app
- **Track:** Real World Assets, Build with CMC: API Hackathon Round 2
- **Demo video:** _[link added at submission]_
- **Machine-readable:** [`/api/scan`](https://assay-rwa.vercel.app/api/scan) · [`/api/asset/gold`](https://assay-rwa.vercel.app/api/asset/gold)

---

## The problem

Gold, Nvidia, Tesla and the S&P 500 all trade on-chain now. Each one trades as **several tokens from different issuers**: Nvidia alone appears as NVDAX (Backed), NVDAon (Ondo), NVDAB (bStocks), rNVDA (Reality), Robinhood's NVDA, Coinbase's NVDAc and more. They claim the same underlying but are separate products, with separate prices, liquidity, issuers and failure modes.

Someone buying tokenized exposure has no quick way to answer:

1. **Which token actually tracks the asset?** One wrapper can sit 50 bps above its siblings for a week.
2. **Which one can I trade size in?** A $250k order is trivial in one wrapper and 400% of daily volume in another.
3. **Which one has come loose?** On 2026-12-09, a TSLA token was priced at $1,448 while every other TSLA wrapper was at $358.
4. **How exposed am I to one issuer?** For gold, one issuer accounts for 62% of wrapper market cap.

Doing this today means opening a dozen token pages, converting grams to troy ounces by hand, and still having no history to tell a one-off print from a structural premium.

## What ASSAY does

| | |
|---|---|
| **Dispersion scanner** | The top 100 tokenized assets, each with every issuer's wrapper on one line, sorted by how much the wrappers disagree. Built from 2 batched CMC calls. |
| **Asset assay** | For one asset: consensus price, CMC average and derivatives mark side by side, every wrapper graded A–F with the reasons, plus plain-language findings computed from the numbers. |
| **Wrapper picker** | Enter a ticket size. Wrappers are ranked by estimated entry cost: premium to the other wrappers plus square-root market impact from 24h volume and 7-day volatility. |
| **"Does the gap persist?"** | 7 days of hourly premium per wrapper, weekend hours shaded. Shows whether a gap is structural, or price discovery while the stock market is shut. |
| **Issuer report card** | Every issuer across 100 assets: median deviation, share of wrappers within ±25 bps, disconnected and unpriced tokens. |
| **API receipts** | Every page lists the exact CMC calls behind it: endpoint, params, credits, CMC timestamp, cache state. |
| **Safety rails** | Per-gram tokens are detected and normalized. Prices no denomination can explain are flagged *disconnected*, and agreeing disconnected tokens are flagged as a second price cluster. |

## What it found on build day (2026-12-09, live CMC data)

- **Gold:** XAUt and PAXG stayed within ±25 bps of the CMC average in **100% of the last 167 hours**. Matrixdock's XAUM averaged **+52 bps** and was within the band only 16% of the time. Comtech's per-gram CGO also ran a premium (+54 bps mean) once normalized. Wrapper choice is a real cost even for the most mature RWA.
- **Spot gold wrappers traded ~55 bps below CMC's gold derivatives mark.**
- **60 assets** had 2+ liquid wrappers. Median spread between the cheapest and dearest liquid wrapper: **41 bps**. Ten were over 100 bps. IBM led at ~334 bps (IBMon at a premium), then QCOM at ~270 bps (QCOMon).
- **Disconnected tokens:** Hyperliquid's TSLA (4.05×) and QQQ (1.7×), two SNDK wrappers agreeing at ~8× the others, two SpaceX wrappers at ~4×, NFLXon at 2.3×. ASSAY flags these instead of averaging them in.

These are observations from public aggregates on one day, not trading advice.

## Screenshots

| | |
|---|---|
| ![Home](docs/screenshots/01-home.png) | ![Scanner](docs/screenshots/02-scanner.png) |
| ![Gold assay](docs/screenshots/04-gold-assay.png) | ![Picker](docs/screenshots/05-gold-picker.png) |
| ![History](docs/screenshots/06-gold-history.png) | ![Receipts](docs/screenshots/08-receipts.png) |
| ![Issuers](docs/screenshots/03-issuers.png) | ![Tesla ledger](docs/screenshots/07-tesla-ledger.png) |

Mobile: [`docs/screenshots/09-mobile.png`](docs/screenshots/09-mobile.png)

## CoinMarketCap API usage

Five endpoints, each doing something no other endpoint could ([details, request/response samples and transformations](API_INTEGRATION.md)):

| Endpoint | Role in ASSAY |
|---|---|
| `GET /v5/real-world-assets/assets/list` | Universe: top 100 assets by tokenized market cap (1 credit) |
| `GET /v5/real-world-assets/quotes/latest` | Every wrapper of 100 assets in **one** call (1 credit): issuer, price, mcap, volume |
| `GET /v5/real-world-assets/quotes/historical` | Hourly CMC average, 7 days: premium baseline and volatility |
| `GET /v3/cryptocurrency/quotes/historical` | Hourly prices of up to 8 wrapper tokens in one batched call |
| `GET /v5/real-world-assets/issuers/list` | Issuer directory for the report card |

**Evidence of real calls:** the receipts panel on every page (live), [`docs/evidence/`](docs/evidence) (raw responses captured 2026-12-09), and the receipts array in `/api/scan`.

**What the API made possible, and where it got in the way:** [CMC_API_FEEDBACK.md](CMC_API_FEEDBACK.md). Short version: the batched RWA quotes endpoint is excellent and the reason this product is feasible. Missing per-token units and timestamps, and RWA market pairs failing on the documented plan, were the main friction.

## Architecture

```mermaid
flowchart LR
  U[Browser] -->|HTML / JSON| N[Next.js 16 server<br/>Vercel]
  subgraph N2[Server only]
    L[load.ts<br/>scan / asset loaders] --> C[client.ts<br/>auth header, timeout,<br/>error map, receipts]
    L --> A[analytics.ts<br/>pure functions:<br/>units, consensus, grades,<br/>HHI, picker, history]
    C --> DC[(Next data cache<br/>5–60 min windows)]
    C -.on failure.-> S[(snapshot.json<br/>real captured responses,<br/>labelled SNAPSHOT)]
  end
  N --> L
  C -->|X-CMC_PRO_API_KEY| CMC[CoinMarketCap Pro API<br/>v5 RWA + v3 crypto]
```

- `src/lib/cmc/`: typed models, server-only client, one function per endpoint with its cache window.
- `src/lib/assay/analytics.ts`: all the maths, pure and unit-tested against a real CMC response.
- `src/app/`: scanner (`/`), asset assay (`/asset/[slug]`), method (`/method`), JSON (`/api/scan`, `/api/asset/[slug]`).
- `src/components/`: hand-built SVG visualizations (assay strip, premium chart); no chart library.

## Run it

Requirements: Node 20+ and a CoinMarketCap API key (the free Basic plan works).

```bash
git clone https://github.com/duongnq2798/assay-rwa.git
cd assay-rwa
npm install
cp .env.example .env.local   # then set CMC_API_KEY
npm run dev                  # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm test` | Vitest unit tests for the analytics, run against a real CMC response fixture |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next config) |
| `npm run build` | Production build |
| `npm run snapshot` | Rebuilds the fallback snapshot from real calls (dev server must run with `CMC_SNAPSHOT_RECORD=1`) |
| `node scripts/capture.mjs` | Regenerates README screenshots with Playwright |

Environment variables: `CMC_API_KEY` (required, server-only) and `NEXT_PUBLIC_SITE_URL` (optional, for metadata).

## Methodology in one paragraph

Each wrapper's price is normalized for denomination (grams vs troy ounces, ×10/×100/×1000 ratios, accepted only within 3%), then compared with the **volume-weighted median of the other wrappers** (leave-one-out, so the biggest token is not 0 bps by construction). Wrappers with ≥ $50k of daily volume set references when available. Grade = tracking (40, full within ±10 bps, zero at 200) + liquidity (35, log volume) + size (15, log market cap) + data completeness (10). Full detail on the [Method page](https://assay-rwa.vercel.app/method).

## Limitations

- CMC publishes one aggregate price per token, refreshed every minute. These are not executable quotes, and gaps of a few bps are noise.
- Liquidity uses 24h volume. RWA market pairs (venue depth) returned `1006` on this key's plan.
- The impact estimate in the picker is a textbook square-root model on public aggregates. It is a ranking aid, not a quote.
- History covers the 8 largest wrappers per asset for 7 days, to stay inside a Basic-plan credit budget.
- ASSAY does not assess redemption rights, custody or legal structure, which also differ between issuers.
- "Disconnected" means unexplained by known denominations. It does not say which side is right.
- Not investment advice.

## Project documents

- [COMPETITION_RESEARCH.md](docs/COMPETITION_RESEARCH.md): verified rules, tracks, criteria
- [TRACK_SELECTION.md](docs/TRACK_SELECTION.md): why Real World Assets
- [PRODUCT_STRATEGY.md](docs/PRODUCT_STRATEGY.md): user, problem, workflow
- [DESIGN.md](docs/DESIGN.md): visual system and the three concepts considered
- [API_INTEGRATION.md](API_INTEGRATION.md): endpoints, samples, caching, errors
- [CMC_API_FEEDBACK.md](CMC_API_FEEDBACK.md): friction report
- [JUDGE_SCORECARD.md](docs/JUDGE_SCORECARD.md): self-review against the criteria
- [SUBMISSION.md](docs/SUBMISSION.md): checklist and X post draft

## Originality

Built from scratch for this hackathon between 2026-12-09 08:59 and the deadline. The CMC integration is the whole product. Open-source dependencies: Next.js, React, Vitest, Playwright (screenshots only).

Market data © CoinMarketCap. ASSAY is an independent project, not affiliated with CoinMarketCap or any issuer named here.
