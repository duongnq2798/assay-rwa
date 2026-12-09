# Track selection

Constraints: solo builder, about 15 hours left when work began, CMC key on Basic limits.

| Track | Product opportunity | Feasibility | Likely competition | Differentiation ceiling | Verdict |
|---|---|---|---|---|---|
| Markets & Trading | Screeners, alerts, PnL | High | **Heaviest**: most of 127 builds will be price screeners and alert bots | Low–medium; hard to stand out on listings/quotes alone | Rejected |
| AI Agents | MCP servers, research agents | Medium | Heavy (MCP wrappers around quotes are the obvious build) | The bar is "does the agent do something a plain API call could not"; an LLM on top of price data rarely clears it without a real analytic core | Rejected |
| Data & Visualisation | Non-obvious insight | High | Medium–heavy (dashboards) | Good, if the insight is real | Runner-up |
| **Real World Assets** | Wrapper comparison, issuer risk, tokenized vs underlying | **High**: 8 v5 endpoints, all but one available on Basic | **Lightest**: newest endpoints, narrow audience | **High**: a problem only multi-issuer RWA data can show | **Selected** |

## Why RWA wins
1. **A problem that only exists now.** In 2026 the same stock trades as 5–9 tokens from different issuers. Holders need to know which one to hold. Nobody else answers that question.
2. **The data fits the problem exactly.** `quotes/latest` returns every wrapper token for 100 assets in one call, each with issuer, price, market cap and volume. Cross-issuer comparison is the natural use of that shape.
3. **It also reveals something non-obvious** (the Data & Vis bar): persistent premiums such as XAUM's, per-gram tokens hidden as fake 97% discounts, disconnected prices, and issuer concentration.
4. **The usefulness criterion is concrete:** "useful to someone tracking tokenized assets". The wrapper picker answers the question that person actually has.

## Why the others lost
- **Markets & Trading:** usefulness would be high, but differentiation against dozens of screeners on listings/quotes would be low.
- **AI Agents:** the AI would wrap analytics we would have to build anyway. Given the time, deterministic and verifiable output beats an LLM layer. ASSAY does expose `/api/scan` and `/api/asset/[slug]` JSON for agents.
- **Data & Vis:** we keep its strengths (non-obvious insight, crafted visuals) but compete where the field is thinner.

## Criteria ASSAY targets
- Does it work (30): live deployed app, real data, tests, fallback.
- Usefulness to someone tracking tokenized assets (25): picker, grades, history, issuer card.
- Interesting use of the API (20): batched RWA quotes, joining v5 RWA with v3 token history, derivatives mark as reference, issuer data → HHI.
- Code & docs (15): typed client, pure tested analytics, receipts, full docs.
- Presentation (10): distinctive identity, demo video, social card.
