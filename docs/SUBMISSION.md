# Submission package

## Checklist (official requirements)
| Requirement | Status |
|---|---|
| Public GitHub repository | ✅ https://github.com/duongnq2798/assay-rwa |
| Working demo / deployed link | ✅ https://assay-rwa.vercel.app |
| Demo video | ✅ `docs/video/assay-demo.mp4` (real footage, ElevenLabs voice-over, sourced archive images) · https://github.com/duongnq2798/assay-rwa/blob/main/docs/video/assay-demo.mp4 |
| CMC endpoints named explicitly | ✅ README "CoinMarketCap API usage" + API_INTEGRATION.md |
| Visible evidence of a real API call (code + response) | ✅ in-app receipts panel, API_INTEGRATION.md, `docs/evidence/` |
| Note on what the API made possible / where it got in the way | ✅ CMC_API_FEEDBACK.md |
| One track selected | ✅ Real World Assets |
| X post with DoraHacks link, demo video, #BuildwithCMC | ⏳ needs the user's account and approval |
| DoraHacks BUIDL | ✅ created: https://dorahacks.io/build/53833 · ⏳ submit to the hackathon with the X post URL |

## DoraHacks form text

**Name:** ASSAY

**Tagline:** Same asset. Different price. Grades every tokenized version of gold, stocks and ETFs using the CoinMarketCap RWA API.

**Track:** Real World Assets

**Description:**
> Nvidia, Tesla, gold and the S&P 500 now trade on-chain as several tokens from different issuers: NVDAX, NVDAon, NVDAB, rNVDA, Robinhood's and Coinbase's NVDA, and more. They claim the same asset but trade at different prices, with very different liquidity, and some have come loose from the asset entirely.
>
> ASSAY puts every wrapper of an asset on one line and grades it. A dispersion scanner covers the top 100 tokenized assets. Each asset gets an assay page with consensus, CMC average and derivatives mark, every wrapper graded A–F, and plain-language findings. A wrapper picker ranks tokens by estimated entry cost for your ticket size. Seven days of hourly premium history shows whether a gap is structural. An issuer report card covers every issuer across 100 assets.
>
> Built on the CMC API: /v5/real-world-assets/assets/list, /v5/real-world-assets/quotes/latest (100 assets in one 1-credit call), /v5/real-world-assets/quotes/historical, /v3/cryptocurrency/quotes/historical (8 tokens batched) and /v5/real-world-assets/issuers/list. Every page shows the receipts of the exact CMC calls behind it.
>
> Build-day findings from live data: XAUt and PAXG stayed within ±25 bps in 100% of hours while XAUM averaged +52 bps. Per-gram gold tokens look 97% cheap until normalized. One TSLA wrapper was priced 4× the others. Median spread across 60 multi-issuer assets was 41 bps.

**Links:** app https://assay-rwa.vercel.app · code https://github.com/duongnq2798/assay-rwa · video https://github.com/duongnq2798/assay-rwa/blob/main/docs/video/assay-demo.mp4

## X post draft (needs the user's approval before posting)

> Same asset. Different price.
>
> Nvidia trades on-chain as 7+ tokens from different issuers. Which one actually tracks it?
>
> ASSAY grades every tokenized stock, ETF and gold token, live from the @CoinMarketCap RWA API (100 assets in a single call).
>
> https://dorahacks.io/build/53833
> #BuildwithCMC

Attach `docs/video/assay-demo.mp4` to the post (or add the YouTube link).

## Remaining user actions
1. Upload `docs/video/assay-demo.mp4` to YouTube (unlisted is fine) or attach it to the X post.
2. Approve the X post and publish it from your account, then paste its URL into the DoraHacks form.
3. Optional: check why the CMC key still shows Basic limits (the registration email must match the CMC account email).
