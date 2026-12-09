# Product strategy

## One sentence
ASSAY tells you which tokenized version of an asset to hold, and which one to avoid.

## Who it is for
| User | Their question | Where ASSAY answers it |
|---|---|---|
| Crypto-native investor buying tokenized stocks or gold | "Which NVDA token do I buy for $25k?" | Wrapper picker |
| Treasury / DAO / fund holding tokenized RWAs | "Is our token tracking, and are we concentrated in one issuer?" | Asset assay, history, issuer HHI |
| DeFi risk teams choosing collateral | "Which wrappers are reliable enough to accept?" | Grades, disconnected flags, history stats |
| Researchers / journalists covering tokenization | "Which issuers actually track their underlyings?" | Issuer report card |

## The problem
The same underlying now trades as many tokens. They diverge in price (tens to hundreds of bps), liquidity (100×), denomination (grams vs ounces) and reliability (some prices disconnected or null). The information sits scattered across token pages, with no cross-issuer view and no history of the gap.

## Core workflow (one, done well)
1. **Scan:** open ASSAY and see where wrappers disagree most right now.
2. **Assay:** open an asset and see every wrapper on one line, graded, with plain-language findings.
3. **Decide:** enter a ticket size and get wrappers ranked by estimated entry cost.
4. **Verify:** check the 7-day history (is the gap persistent?) and the receipts (what data, how fresh).

## Why CMC makes it possible
Only CMC's RWA endpoints link underlying → wrapper tokens → issuers with prices and volumes, in one batched call. The v3 historical endpoint adds per-token hourly history keyed by the same `crypto_id`. Without both, the product would need a token registry, an issuer registry and a price feed per chain.

## Feature → data → value
| Feature | CMC data | Processing | User gain | Beyond raw API |
|---|---|---|---|---|
| Scanner | assets/list + batched quotes/latest | Unit normalization, leave-one-out deviation, spread | Finds the assets where wrapper choice matters | Raw API has no cross-wrapper comparison |
| Grades | tokens[] price/volume/mcap | 40/35/15/10 score | One glance: hold, caution, avoid | Combines four signals with explanations |
| Picker | tokens[] + RWA hourly history | Premium + σ√(Q/V) impact | Ranked choice for *their* ticket size | Personalized, cost-based |
| History | RWA hourly avg + v3 token hourly | Hour-aligned premium stats, weekend split | Structural vs transient gaps | Needs two endpoints joined |
| Issuer card | tokens[] across 100 assets + issuers/list | Median deviation, hit rate, failures | Issuer-level trust signal | Aggregates hundreds of tokens |
| Receipts | status object | Credits, timestamps, cache state | Trust and verifiability | Makes provenance visible |

## What we left out on purpose
- No LLM commentary: every sentence on the page is computed from the numbers shown.
- No accounts, alerts or portfolio sync: not needed to prove the core value in the time available.
- No fake data: if CMC fails, the UI says so or shows a *labelled* snapshot of real responses.

## Next steps (after the hackathon)
Alerts when a wrapper leaves its band, per-token staleness once CMC exposes it, venue depth from market pairs on a higher plan, and redemption/fee metadata per issuer.
