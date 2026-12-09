# Submission package

## Checklist (official requirements)
| Requirement | Status |
|---|---|
| Public GitHub repository | ✅ https://github.com/duongnq2798/assay-rwa |
| Working demo / deployed link | ✅ https://assay-rwa.vercel.app |
| Demo video | ✅ `docs/video/assay-demo.mp4` (real footage, ElevenLabs voice-over, sourced archive images) · https://assay-rwa.vercel.app/demo |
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

**Links:** app https://assay-rwa.vercel.app · code https://github.com/duongnq2798/assay-rwa · video https://assay-rwa.vercel.app/demo

## X post draft (X Premium long post; needs the user's approval before posting)

```
I built ASSAY for #BuildwithCMC: a grading desk for tokenized stocks, ETFs and gold.

The problem: Nvidia now trades on-chain as 8 tokens from 7 issuers. Same share, different prices. Which one should you actually hold?

ASSAY answers it with live data from the @CoinMarketCap RWA API:

• Dispersion scanner: the top 100 tokenized assets, every issuer's token on one line
• A–F grade for every wrapper: tracking, liquidity, size, data quality
• Wrapper picker: ranks tokens by real entry cost for your ticket size
• 7-day hourly history: is a premium structural, or just weekend noise?
• Receipts: every number shows the exact CMC call behind it

What the live data showed on build day:
• XAUt and PAXG stayed within ±25 bps every hour for a week, while XAUM sat ~50 bps rich
• One TSLA token was priced at 4× the share
• Median spread across 60 multi-issuer assets: ~43 bps

CMC's RWA quotes endpoint prices 100 assets and every wrapper in a single call. That one endpoint is what made ASSAY possible.

Demo: https://assay-rwa.vercel.app/demo
BUIDL: https://dorahacks.io/build/53833
Code: https://github.com/duongnq2798/assay-rwa

#BuildwithCMC #RWA #Tokenization
```

Attach docs/video/assay-demo.mp4 natively (3:22, within X Premium's upload limit).

## Remaining user actions
1. Approve and publish the X post above from your account, then send the post URL.
2. In the DoraHacks "Submit Build" form (ASSAY + Real World Assets already selected): paste the X post URL, enter your CMC account email, tick the Terms checkbox, then click Submit for Review (or let Claude click it after you confirm).
3. Optional: check why the CMC key still shows Basic limits (the registration email must match the CMC account email).
4. Delete the ElevenLabs keys you lent once you are happy with the video (they only live in the git-ignored .env.local).
