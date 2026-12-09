# Competition research

Verified on 2026-12-09 against the DoraHacks detail and tracks pages and the CMC API docs, read in a browser. **Fact** = stated on an official page. **Observed** = measured with the real API. **Assumption** = our inference.

## 1. Verified facts
| Item | Value | Source |
|---|---|---|
| Name | Build with CMC: API Hackathon, Round 2 | DoraHacks detail |
| Submissions | Open Wed 18 Nov 2026 00:00 UTC, close **Wed 9 Dec 2026 23:59 UTC** | DoraHacks detail ("Deadline 2026/12/10 07:00" in UTC+7) |
| Judging / results | 10–25 Dec 2026 / 30 Dec 2026 | DoraHacks detail |
| Prizes | Top 3: 12-month Professional / Growth / Startup API grants · Top 10 plushie · Top 30 keyboard | DoraHacks detail |
| Scale at time of reading | 127 builds, 358 hackers | DoraHacks header |

## 2. Eligibility (fact)
18+, worldwide (shipping exclusions listed), solo or teams up to 4. Work must be original and built for the hackathon; pre-existing projects only if the CMC integration is new and clearly identified. AI assistants and open source allowed, no declaration required. Multiple submissions allowed, one prize per team.

## 3. Required in every submission (fact)
1. Public GitHub repository
2. Working demo, deployed link or screen recording
3. X post linking the DoraHacks submission and demo video, with **#BuildwithCMC**, portraying the CMC API positively; post URL pasted into the form
4. CMC endpoints used, named explicitly
5. Visible evidence of a real API call: code and response
6. A short note on what the API made possible and where it got in the way
7. One track selected
DoraHacks badges also mark "GitHub link required" and "Demo video required".

## 4. Tracks (fact, from the Tracks tab)
| Track | Scope | 25-point criterion |
|---|---|---|
| Markets and Trading Tools | screeners, alerts, scanners, PnL, backtesting | Usefulness to a real trader or investor |
| AI Agents and Automation | MCP, agent tools, research assistants | Does the agent do something a plain API call could not |
| Data and Visualisation | dashboards, research, comparative analysis | Does it reveal something genuinely non-obvious |
| Real World Assets | RWA screeners, issuer explorers, **tools that compare a tokenized asset against its underlying**, mixed portfolios | Usefulness to someone tracking tokenized assets |

## 5. Judging (fact)
Each track out of 100: Does it work 30 · track-specific usefulness 25 · Interesting use of the API 20 · Code quality and documentation 15 (Data & Vis: craft and clarity) · Presentation 10.

## 6. API access
- **Fact:** a free Startup tier for registered participants, matched by the CMC account email. Access reverts to Basic when submissions close.
- **Observed:** on 2026-12-09 the key used here reported Basic limits (`credit_limit_monthly: 15000`, `rate_limit_minute: 50`). So we designed for Basic.
- **Observed:** all RWA endpoints we needed work on this key, except `/v5/real-world-assets/market-pairs/list` (1006).

## 7. Restrictions (fact)
Do not commit keys (counts against code quality). Do not share or resell keys. Vote manipulation, spam or misrepresentation means disqualification.

## 8. Opportunities (assumption)
- RWA endpoints are new (v5) and the most specific track. Fewer entrants and a clear usefulness bar.
- The tracks page explicitly invites "tools that compare a tokenized asset against its underlying". Comparing wrappers *against each other and the derivatives mark* is the closest thing the data supports, since CMC exposes no TradFi price feed for the underlying.
- "Visible evidence of a real API call" can be built into the product (receipts) rather than only shown in the README.

## 9. Technical risks and mitigations
| Risk | Mitigation |
|---|---|
| Basic credits (15k/mo) during a 2-week judging window | Batched calls, shared data cache (5–60 min), labelled real-data snapshot fallback |
| Mixed denominations, bad prints | Unit detection, disconnected-token flags |
| 15 hours left at start | One core workflow, pure tested analytics, deploy early, then polish |

## 10. Strategy
Real World Assets track. One product, ASSAY: wrapper intelligence for tokenized assets. Ship the scanner and asset assay on live data first, then the picker and history, then docs and video.
