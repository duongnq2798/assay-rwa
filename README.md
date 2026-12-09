<p align="center"><img src="docs/brand/social-card.png" alt="ASSAY: Same asset. Different price." width="100%"></p>

<h1 align="center">ASSAY</h1>

<p align="center">
  <b>Same asset. Different price.</b><br>
  ASSAY grades every tokenized version of a real-world asset against the others, live from the CoinMarketCap RWA API.
</p>

<p align="center">
  <a href="https://assay-rwa.vercel.app"><b>Open the live app</b></a> ·
  <a href="https://youtu.be/TPZzQWC1694"><b>Watch the 3-min demo</b></a> ·
  <a href="https://dorahacks.io/build/53833">DoraHacks BUIDL</a> ·
  <a href="https://assay-rwa.vercel.app/method">Method</a> ·
  <a href="https://assay-rwa.vercel.app/api/scan">JSON API</a>
</p>

<p align="center">
  Track: <b>Real World Assets</b> · Build with CMC: API Hackathon Round 2 · Next.js 16 · TypeScript · 25 unit tests · No chart library, no LLM text
</p>

---

## Contents

1. [Demo video](#demo-video)
2. [The problem](#the-problem)
3. [What ASSAY does](#what-assay-does)
4. [How to use it: a guided tour](#how-to-use-it-a-guided-tour)
5. [What it found on build day](#what-it-found-on-build-day)
6. [CoinMarketCap API usage](#coinmarketcap-api-usage)
7. [Run it yourself](#run-it-yourself)
8. [Deploy your own](#deploy-your-own)
9. [Architecture](#architecture)
10. [Methodology](#methodology)
11. [Limitations](#limitations)
12. [Project documents and credits](#project-documents-and-credits)

---

## Demo video

<a href="https://youtu.be/TPZzQWC1694"><img src="docs/video/poster.jpg" alt="ASSAY demo video: click to play" width="100%"></a>

**[▶ Watch on YouTube (3 min 22 s, 1080p, captions)](https://youtu.be/TPZzQWC1694)** · in the app: [assay-rwa.vercel.app/demo](https://assay-rwa.vercel.app/demo) · direct MP4: [assay-rwa.vercel.app/video/assay-demo.mp4](https://assay-rwa.vercel.app/video/assay-demo.mp4) · captions: [`assay-demo.srt`](docs/video/assay-demo.srt)

The video is real footage of the deployed app, recorded frame by frame from the live site with Playwright on 9 Dec 2026, with nothing mocked. It opens with archive material on how assayers tested gold, using public-domain woodcuts from Agricola's *De re metallica* (1556) and freely licensed photos from Wikimedia Commons. The news timeline on screen is sourced to the issuers' own announcements; see [research and credits](docs/video/assets/RESEARCH.md). The voice-over is ElevenLabs (voice "Eric", Eleven v3) and the music is Eleven Music. The whole film is reproducible from [`scripts/video/`](scripts/video).

---

## The problem

In 2025 tokenized stocks went mainstream. Backed launched xStocks on Solana, Robinhood began issuing stock tokens to EU customers on Arbitrum, and Ondo opened Global Markets with 100+ US stocks and ETFs ([sources](docs/video/assets/RESEARCH.md)). The result is that **one asset now trades as many tokens from different issuers.** CoinMarketCap lists Nvidia as NVDAX (Backed), WNVDAX (Backed), NVDAon (Ondo), NVDAB (bStocks), rNVDA (Reality), NVDA (Robinhood), NVDAc (Coinbase) and NVDA.D (Dinari), plus a derivatives market.

They all claim the same share, but they are separate products, with separate prices, liquidity, issuers and failure modes. Someone buying tokenized exposure has no quick way to answer:

1. **Which token actually tracks the asset?** One gold wrapper sat about 50 bps above its siblings for a whole week.
2. **Which one can I trade size in?** A $250k order is trivial in one wrapper and several times the daily volume of another.
3. **Which one has come loose?** On build day a TSLA token was priced at about $1,449 while every other TSLA wrapper was at about $357.
4. **How exposed am I to one issuer?** For gold, a single issuer holds most of the wrapper market cap.

Today the answer means opening a dozen token pages, converting grams to troy ounces by hand, and still having no history to tell a one-off print from a structural premium.

## What ASSAY does

| Feature | What you get |
|---|---|
| **Dispersion scanner** | The top 100 tokenized assets, each with every issuer's wrapper drawn on one line, sorted by how much the wrappers disagree. Two batched CMC calls price the whole market. |
| **Asset assay** | For one asset: ASSAY consensus, CMC's average tokenized price and the derivatives mark side by side. Every wrapper is graded A–F with its reasons, and the findings are sentences computed from the numbers. |
| **Wrapper picker** | Enter a ticket size. Wrappers are ranked by estimated entry cost, which is the premium to the other wrappers plus square-root market impact from 24h volume and 7-day volatility. |
| **"Does the gap persist?"** | 7 days of hourly premium per wrapper, with weekend hours shaded. Tells a structural premium apart from price discovery while the stock market is shut. |
| **Issuer report card** | Every issuer across 100 assets: median deviation, share of hours within ±25 bps, and counts of disconnected and unpriced tokens. |
| **API receipts** | Every page lists the exact CMC calls behind it: endpoint, parameters, credits, CMC timestamp and cache state. The key itself is never shown or sent to the browser. |
| **Safety rails** | Per-gram tokens are detected and normalized. Prices that no known denomination explains are flagged *disconnected* and kept out of the consensus. Disconnected tokens that agree with each other are flagged as a second price cluster. |
| **JSON for bots and agents** | `/api/scan` and `/api/asset/<slug>` return the same assay as JSON, receipts included. |

## How to use it: a guided tour

### 1. Scan the market for disagreement

Open **[assay-rwa.vercel.app](https://assay-rwa.vercel.app)**. The scanner lists the top 100 tokenized assets by tokenized market cap. Each row draws every wrapper as a dot on one line: vermilion dots trade at a premium to the other wrappers, cobalt dots at a discount. **Spread** is the gap between the cheapest and the dearest wrapper with more than $50k of daily volume.

<img src="docs/screenshots/02-scanner.png" alt="Dispersion scanner: top 100 tokenized assets, wrappers on one line, sorted by spread" width="100%">

- Filter by **Stock / ETF / Commodity**, or search by asset, token or issuer.
- Keep **"Only assets with 2+ liquid wrappers"** checked to see the comparable assets. Untick it to see the whole universe.
- Sort by spread, tokenized cap, 24h volume or issuer concentration. Click any row to open its assay.

### 2. Open an asset's assay

The top of every asset page sets three independent prices side by side: the **ASSAY consensus** (volume-weighted median of same-unit liquid wrappers), **CMC's average tokenized price**, and the **derivatives mark**. Next to them are the wrapper count and spread.

<img src="docs/screenshots/11-nvidia-assay.png" alt="Nvidia assay: consensus, CMC average, derivatives mark, the assay strip and computed findings" width="100%">

Below the prices, the assay strip places each wrapper at its premium to the others, and the findings explain it in plain language. Every sentence is computed from the numbers on the page.

### 3. Pick a wrapper for your ticket size

The **wrapper picker** (right of the strip) ranks wrappers by estimated entry cost for the size you type in. Try the presets: at $25k almost every liquid wrapper works, while at $2.5M the thin wrappers drop out because the order would be a large share of their daily volume.

<img src="docs/screenshots/05-gold-picker.png" alt="Wrapper picker ranking gold tokens by premium plus estimated impact at $250K" width="100%">

### 4. Read the ledger

Every wrapper gets a grade from A to F: tracking (40 points), liquidity (35), size (15) and data quality (10). Hover a grade to see its parts. Flags explain anything unusual: per-gram unit normalized, thin volume, disconnected price, no price.

<img src="docs/screenshots/07-tesla-ledger.png" alt="Tesla ledger: graded wrappers, with Hyperliquid's TSLA flagged as disconnected" width="100%">

### 5. Check whether the gap persists

**"Does the gap persist?"** joins 7 days of hourly CMC RWA history with each token's own hourly history. Weekend hours are shaded, because tokenized stocks keep trading when the stock market is shut. Hover for exact values and click legend entries to hide lines.

<img src="docs/screenshots/06-gold-history.png" alt="7-day hourly premium chart for gold wrappers, weekend hours shaded" width="100%">

### 6. Verify the receipts

Open **"CMC API receipts for this view"** at the bottom of any page to see each request line, HTTP status, credit cost and CMC timestamp. If CMC were unreachable, the page would say **SNAPSHOT** and show real recorded responses. It never shows invented numbers.

<img src="docs/screenshots/08-receipts.png" alt="Receipts panel listing the exact CoinMarketCap calls behind the page" width="100%">

### 7. Compare issuers

The **issuer report card** on the home page ranks every issuer across the 100 assets by how closely its tokens track their siblings.

<img src="docs/screenshots/03-issuers.png" alt="Issuer report card" width="100%">

### 8. Use it from code

```bash
# Whole market: 100 assets, every wrapper, plus receipts
curl -s https://assay-rwa.vercel.app/api/scan | jq '.assets[] | {symbol, dispersionBps, best: .best.symbol}' | head -40

# One asset, including 7-day hourly history per wrapper
curl -s https://assay-rwa.vercel.app/api/asset/gold | jq '.history[] | {symbol, meanBps, withinBand}'
```

On a phone the same views stack into one column ([mobile screenshot](docs/screenshots/09-mobile.png)). The [Method page](https://assay-rwa.vercel.app/method) documents every formula and threshold.

<img src="docs/screenshots/12-method.png" alt="Method page" width="100%">

## What it found on build day

Snapshot from live CMC data on **9 Dec 2026 at 10:03 UTC**. These numbers move, so open the app for current values.

- **Gold:** XAUt and PAXG stayed within ±25 bps of the CMC average in **100% of the last 167 hours**. Matrixdock's XAUM averaged **+52 bps** and was inside that band only 16% of the time. Comtech's per-gram CGO also ran a premium (+54 bps mean) once normalized. Choosing the wrapper is a real cost, even for the most mature RWA.
- **Spot gold wrappers traded about 55 bps below CMC's gold derivatives mark.**
- **60 assets** had two or more liquid wrappers. The median spread between the cheapest and dearest liquid wrapper was **about 43 bps**, and **9 assets were over 100 bps**. IBM led at about 327 bps (IBMon at a premium), followed by QCOM at about 260 bps.
- **Disconnected tokens:** Hyperliquid's TSLA traded at about 4× the share price. ASSAY found 8 such tokens across the top 100 and flags them instead of averaging them in.

These are observations from public aggregates on one day, not trading advice.

## CoinMarketCap API usage

Five endpoints, each doing something no other endpoint could. [API_INTEGRATION.md](API_INTEGRATION.md) has request and response samples and the transformations applied.

| Endpoint | Role in ASSAY | Cache |
|---|---|---|
| `GET /v5/real-world-assets/assets/list` | Universe: top 100 assets by tokenized market cap (1 credit) | 10 min |
| `GET /v5/real-world-assets/quotes/latest` | Every wrapper of 100 assets in **one** call (1 credit): issuer, price, market cap, volume | 5 min |
| `GET /v5/real-world-assets/quotes/historical` | Hourly CMC average for 7 days: the premium baseline and volatility | 60 min |
| `GET /v3/cryptocurrency/quotes/historical` | Hourly prices of up to 8 wrapper tokens in one batched call | 60 min |
| `GET /v5/real-world-assets/issuers/list` | Issuer directory for the report card | 60 min |

**Evidence of real calls:**
- the receipts panel on every page (live);
- [`docs/evidence/`](docs/evidence), the raw responses captured on 9 Dec 2026, including the key's plan info and the `1006` error from market pairs;
- the `receipts` array in [`/api/scan`](https://assay-rwa.vercel.app/api/scan).

**What the API made possible, and where it got in the way:** [CMC_API_FEEDBACK.md](CMC_API_FEEDBACK.md). In short, the batched RWA quotes endpoint is excellent and is the reason this product is feasible. The main friction was missing per-token units and timestamps, and RWA market pairs failing on the documented plan.

## Run it yourself

### Prerequisites

- **Node.js 20 or newer** (developed on Node 24) and npm.
- **A CoinMarketCap API key.** Create a free account at [coinmarketcap.com/api](https://coinmarketcap.com/api/), then copy the key from the developer dashboard. The free Basic plan is enough for development. The home page costs 3 credits and an asset page about 14 (most of it the hourly history), and every response is cached for 5–60 minutes.

### Step by step

```bash
# 1. Get the code
git clone https://github.com/duongnq2798/assay-rwa.git
cd assay-rwa

# 2. Install dependencies
npm install

# 3. Add your key (server-side only; .env.local is git-ignored)
cp .env.example .env.local
#    then edit .env.local and set CMC_API_KEY=<your key>

# 4. Start the dev server
npm run dev
#    open http://localhost:3000
```

The header shows a green **CMC LIVE** marker when live data is flowing. With no key, or if CMC is down, the main pages (scanner, gold, Nvidia, Tesla and the other recorded assets) still run on the bundled snapshot of real responses, and every such view is labelled **SNAPSHOT**.

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `CMC_API_KEY` | yes | CoinMarketCap Pro API key. Read only on the server and sent only to `pro-api.coinmarketcap.com`. |
| `NEXT_PUBLIC_SITE_URL` | no | Public URL used for metadata and social cards. |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm test` | Vitest unit tests for the analytics and the API client, run against a real CMC response fixture (25 tests) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next.js config) |
| `npm run build` then `npm start` | Production build and server |
| `npm run snapshot` | Rebuilds the fallback snapshot from real calls (start the dev server with `CMC_SNAPSHOT_RECORD=1` first) |
| `node scripts/capture.mjs` | Regenerates the README screenshots from the live site |
| `node --env-file=.env.local scripts/video/voice.mjs` | Regenerates the demo voice-over (needs ElevenLabs keys in `.env.local`) |
| `node scripts/video/film.mjs` then `node scripts/video/assemble.mjs` | Re-records and assembles the demo video |

### Troubleshooting

| What you see | Cause | Fix |
|---|---|---|
| `SNAPSHOT` badge, hint "API key missing or invalid" | CMC error 1001/1002 | Check `CMC_API_KEY` in `.env.local` and restart `npm run dev` |
| "This endpoint is not included in the API key's plan" | CMC error 1006 | Expected only for market pairs; the five endpoints above work on Basic |
| "Per-minute rate limit reached" | CMC error 1008 | Wait a minute; responses are cached for 5–60 min after that |
| "Daily or monthly credit cap reached" | CMC error 1009/1010 | The app keeps serving the labelled snapshot until credits reset |

## Deploy your own

1. Fork the repository and import it in [Vercel](https://vercel.com/new). Framework preset: Next.js, with no build settings to change.
2. Add `CMC_API_KEY` under **Settings → Environment Variables** for Production and Preview.
3. Deploy. The data cache means each asset page calls CMC at most once per cache window, however many visitors you have.

Any Node host that runs `npm run build && npm start` works the same way.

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

```
src/
  app/
    page.tsx                 scanner, issuer report card, receipts (/)
    asset/[slug]/page.tsx    the assay for one asset
    method/page.tsx          formulas and thresholds
    api/scan, api/asset/[slug]   JSON endpoints
  components/                hand-built SVG: AssayStrip, PremiumChart; tables; Picker; Receipts
  lib/
    cmc/client.ts            server-only client: header auth, 12 s timeout, error hints, receipts, snapshot fallback
    cmc/rwa.ts               one function per endpoint, each with its cache window
    assay/analytics.ts       all the maths, pure and unit-tested
    assay/load.ts            orchestrates calls for a page, isolates history failures
  data/snapshot.json         real CMC responses recorded on 9 Dec 2026 (fallback only)
scripts/                     screenshots, responsive check, brand renders, demo film
docs/                        research, strategy, design, evidence, screenshots, video
```

## Methodology

Each wrapper's price is first **normalized for denomination**: grams vs troy ounces (31.1035 g/oz), and ×10/×100/×1000 ratios, accepted only within 3%. It is then compared with the **volume-weighted median of the other wrappers**. This is a leave-one-out reference, so the biggest token is not at 0 bps by construction. Wrappers with at least $50k of daily volume set the reference when enough exist.

**Grade** = tracking (40, full marks within ±10 bps and zero at 200 bps) + liquidity (35, log of 24h volume) + size (15, log of market cap) + data completeness (10).

**Picker cost** = |premium| + σ_daily × √(order ÷ 24h volume), the textbook square-root impact model.

Full detail, with every threshold, is on the [Method page](https://assay-rwa.vercel.app/method).

## Limitations

- CMC publishes one aggregate price per token, refreshed every minute. These are not executable quotes, and gaps of a few bps are noise.
- Liquidity uses 24h volume. RWA market pairs (venue depth) returned `1006` on this key's plan.
- The picker's impact estimate is a textbook model applied to public aggregates. It is a ranking aid, not a quote.
- History covers the 8 largest wrappers per asset over 7 days, to stay inside a Basic-plan credit budget.
- ASSAY does not assess redemption rights, custody or legal structure, which also differ between issuers.
- "Disconnected" means no known denomination explains the price. It does not say which side is right.
- Not investment advice.

## Project documents and credits

- [COMPETITION_RESEARCH.md](docs/COMPETITION_RESEARCH.md): verified rules, tracks and criteria
- [TRACK_SELECTION.md](docs/TRACK_SELECTION.md): why Real World Assets
- [PRODUCT_STRATEGY.md](docs/PRODUCT_STRATEGY.md): user, problem, workflow
- [DESIGN.md](docs/DESIGN.md): the "assay office" visual system and the concepts considered
- [API_INTEGRATION.md](API_INTEGRATION.md): endpoints, samples, caching, errors
- [CMC_API_FEEDBACK.md](CMC_API_FEEDBACK.md): what helped and what got in the way
- [JUDGE_SCORECARD.md](docs/JUDGE_SCORECARD.md): self-review against the judging criteria
- [SUBMISSION.md](docs/SUBMISSION.md): submission checklist
- Video research and image credits: [RESEARCH.md](docs/video/assets/RESEARCH.md) · [CREDITS.md](docs/video/assets/CREDITS.md). Archive images are public domain or CC BY / CC BY-SA, credited on screen and in the end card.

**Originality.** Built from scratch for this hackathon on 9 Dec 2026, and the CMC integration is the whole product. Open-source dependencies: Next.js, React, Vitest, Playwright (screenshots and video only).

Market data © CoinMarketCap. ASSAY is an independent project, not affiliated with CoinMarketCap or with any issuer named here.
