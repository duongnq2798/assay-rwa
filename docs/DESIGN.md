# Design

## Three directions considered
| | A. Terminal | B. Glass dashboard | **C. Assay office (chosen)** |
|---|---|---|---|
| Idea | Dark Bloomberg-style grid | Gradient cards, glassmorphism | A precious-metals assay office: paper, ink, stamps, ledgers |
| Type | Mono everywhere | Geometric sans | Editorial serif display + clean sans + tabular mono numbers |
| Colour | Green/red on black | Purple-blue gradients | Warm paper, ink, **one hot (premium) and one cold (discount)** |
| Why not / why | Looks like every trading tool; hostile to newcomers | The "AI crypto dashboard" look judges have seen 100 times | Fits the domain (assaying = testing what a token is really worth), memorable, calm enough for dense data |

## Identity
- **Name:** ASSAY. To assay is to test the purity of a metal. Every token claims to be the asset; ASSAY tests the claim.
- **Mark:** a reference ring with its true centre, and one vermilion dot slightly off it. Every wrapper is that dot: close to the asset, never exactly on it. The mark is also the product's main chart (the assay strip) reduced to an icon. Files: [`docs/brand/`](brand/).
- **Wordmark:** Instrument Sans Bold, uppercase, +0.28em tracking, like a hallmark punch.

## Tokens
| Token | Value | Use |
|---|---|---|
| `--paper` | `#F2EEE4` | Page |
| `--paper-2/3` | `#E9E4D7` / `#DFD8C7` | Hover rows, bands, weekend shading |
| `--ink` | `#16140F` | Text, rules, A-grade stamp |
| `--ink-2/3` | `#48443A` / `#847E70` | Secondary text, labels |
| `--rule` | `#CDC5B3` | Hairlines |
| `--premium` | `#D9441C` | Priced above others; brand dot; F grades |
| `--discount` | `#2747C9` | Priced below others |
| `--ok` / `--warn` | `#2F6B48` / `#A66A00` | Live pill / thin-liquidity flags |

Colour is never the only signal: deviations always carry a sign and a number, grades a letter.

## Typography
- Display: **Instrument Serif** (headlines, grades, big figures). Italic for the one emotional phrase ("Different price.").
- UI: **Instrument Sans**.
- Numbers and labels: **JetBrains Mono** with tabular figures and slashed zero, so columns align and 0/O never get confused in prices.

## Layout
12-column feel on a 1280px max width, gutters `clamp(16px, 4vw, 48px)`. Sections are separated by hairlines, not cards. The only boxed elements are things you act on (hero callout, picker, receipts), and they get a 1px ink border, plus an offset "stacked paper" shadow on the hero callout.

## Data visualisation language
- **Assay strip** (signature): a horizontal axis in bps, tick at zero, ±10 bps band, one dot per wrapper sized by √market cap, coloured by sign. Used at 220px in tables, at full width on asset pages, and in the logo.
- **Premium chart:** hourly lines per wrapper, weekends shaded (when stock markets are shut), symmetric y-range rounded to whole gridlines, hover crosshair with all values, legend toggles. Hand-built SVG, no chart library.
- **Grades:** circular stamps (A filled ink, B outline, C/D faded, F vermilion, unpriced dashed).

## Motion
Restrained, informational: hero lines rise in (700ms, staggered 90ms); strip dots slide from centre to their deviation (so movement *is* the deviation); the live pill pulses; the brand dot shifts toward centre on hover ("assaying"). All motion is disabled under `prefers-reduced-motion`.

## Responsive
Breakpoints at 1024 (stack two-column sections, 2×2 stat grids), 768 (hide secondary columns, tighter sections) and 480 (compact nav, receipt meta stacked). Tables scroll horizontally rather than wrap numbers. Checked at 1440, 1280, 1024, 768, 390 and 360.

## Accessibility
Semantic tables with sortable headers (`aria-sort`), `aria-pressed` on toggles, labelled inputs, visible focus ring in the premium colour, SVG charts with `role="img"` and descriptive labels, and per-dot `<title>` tooltips.
