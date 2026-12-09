# Judge scorecard (self-review)

Written as an outside judge would score it, after the build. The scores are estimates, and the weaknesses are listed on purpose.

## Does it work: 30
**Evidence:** deployed at https://assay-rwa.vercel.app. All pages and JSON routes return 200 on live CMC data. Unit tests: 25 passing (`npm test`), covering the analytics on a real CMC response plus the API client (auth header, error mapping, snapshot fallback). Typecheck, lint and production build are clean. No horizontal overflow at 1440/1280/1024/768/390/360 (`scripts/responsive-check.mjs`). Partial failures degrade per section. A total CMC outage serves a labelled snapshot of real responses.
**Weaknesses:** the key is on Basic limits (15k credits/mo). Heavy judging traffic on many uncached assets could reach the cap. The snapshot covers the scanner and the top ~13 assets only.
**Estimate:** 26–28 / 30.

## Usefulness to someone tracking tokenized assets: 25
**Evidence:** answers concrete decisions: which wrapper to buy for a ticket size (picker), whether a gap is structural (7-day history), which issuer dominates (HHI), and which tokens are disconnected or unpriced. Real findings on build day: XAUM's persistent +52 bps premium, per-gram gold tokens that look like −97%, TSLA/QQQ wrappers at 4×/1.7×, and a 41 bps median spread across 60 multi-issuer assets.
**Weaknesses:** no alerts or saved watchlists. No issuer redemption/fee/custody data (not in the API). Aggregate prices are not executable quotes.
**Estimate:** 20–22 / 25.

## Interesting use of the API: 20
**Evidence:** the batched `quotes/latest` covers 100 assets for 1 credit. v5 RWA history is joined with v3 per-token history by `crypto_id`. The derivatives pseudo-token is used as an independent mark. Issuer IDs give concentration. Unit detection works around a gap in the data model. The whole market costs 3 credits per refresh. Receipts make each call visible.
**Weaknesses:** market pairs (venue depth) could not be used (1006 on this plan).
**Estimate:** 17–19 / 20.

## Code quality and documentation: 15
**Evidence:** typed models of verified response shapes, a server-only client, pure analytics separate from I/O, tests, no secrets in git, `.env.example`, README with setup, architecture, endpoint list, samples and limitations, plus API_INTEGRATION and CMC_API_FEEDBACK.
**Weaknesses:** no end-to-end tests in CI (the responsive and capture scripts are manual). Inline styles in a few page components.
**Estimate:** 13–14 / 15.

## Presentation: 10
**Evidence:** an original identity (assay-office visual language, a mark that is the product's chart), a 2:25 demo video of real footage, a social card, and an opening line people remember: "Same asset. Different price."
**Weaknesses:** the video has captions but no voice-over.
**Estimate:** 8–9 / 10.

## Overall
About 84–92 / 100. The biggest remaining risks: API credit exhaustion during judging, and judges who expect alerts or portfolio features.

## Fixed after the independent review
| Issue found | Fix |
|---|---|
| The top-volume wrapper always scored 0 bps (it defines the median) | Leave-one-out reference |
| Leave-one-out double-counted the spread with two wrappers | Spread from normalized prices (dearest ÷ cheapest) |
| "Broken" overstated certainty for ratio/share-class tokens | Renamed "disconnected", plus second-price-cluster detection |
| The logo read like ® at small sizes | Tick replaced by a centre point |
| Page overflow at 360–390px | Wrapping rules for flags and the method table |
| No way to find an asset quickly | Scanner search (asset, token, issuer) |
| API client untested | 7 client tests with mocked fetch |
