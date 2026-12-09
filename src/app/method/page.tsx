import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = { title: "Method" };

export default function Method() {
  return (
    <>
      <SiteHeader />
      <main className="wrap" style={{ paddingBottom: 96 }}>
        <section className="asset-hero" style={{ borderBottom: 0 }}>
          <span className="eyebrow">Methodology</span>
          <h1 className="display" style={{ fontSize: "clamp(48px, 7vw, 96px)", margin: "12px 0 0" }}>
            How an assay is made
          </h1>
        </section>
        <article className="prose">
          <p>
            A tokenized stock or ounce of gold is a promise from an issuer. Several issuers now make the same promise for the
            same asset: Nvidia trades on-chain as NVDAX, NVDAon, NVDAB, rNVDA, Robinhood&apos;s and Coinbase&apos;s NVDA, and more.
            Each has its own price, its own liquidity and its own issuer risk. ASSAY puts all of them on one line and grades them.
          </p>

          <h2>1 · Data</h2>
          <p>All data comes from the CoinMarketCap Pro API, server-side, with the key in an environment variable.</p>
          <table>
            <tbody>
              <tr>
                <th>Endpoint</th>
                <th>What ASSAY takes from it</th>
              </tr>
              <tr>
                <td>
                  <code>/v5/real-world-assets/assets/list</code>
                </td>
                <td>The universe: top 100 assets by tokenized market cap. 1 credit.</td>
              </tr>
              <tr>
                <td>
                  <code>/v5/real-world-assets/quotes/latest</code>
                </td>
                <td>
                  Every wrapper token per asset: issuer, price, market cap, 24h volume, plus CMC&apos;s average tokenized price.
                  100 assets in one batched call, 1 credit.
                </td>
              </tr>
              <tr>
                <td>
                  <code>/v5/real-world-assets/quotes/historical</code>
                </td>
                <td>Hourly CMC average over 7 days: the baseline for premium history and volatility.</td>
              </tr>
              <tr>
                <td>
                  <code>/v3/cryptocurrency/quotes/historical</code>
                </td>
                <td>Hourly price for up to 8 wrappers, batched by crypto_id in one call.</td>
              </tr>
              <tr>
                <td>
                  <code>/v5/real-world-assets/issuers/list</code>
                </td>
                <td>Issuer directory and catalogue sizes for the report card.</td>
              </tr>
            </tbody>
          </table>

          <h2>2 · Consensus</h2>
          <p>
            Consensus is the <b>volume-weighted median</b> of wrapper prices, using only wrappers with at least $50k of 24h
            volume when two or more exist. A median resists one bad print; volume weighting lets the tokens people actually
            trade set the level. Each wrapper is then measured against the volume-weighted median of the{" "}
            <b>other</b> wrappers (leave-one-out). Without that, the highest-volume token sets the median and always scores
            0 bps, which would reward size rather than tracking. CMC&apos;s own average tokenized price and, where CMC lists one, the asset&apos;s derivatives mark
            are shown next to it as independent references. The derivatives token is never graded as a wrapper.
          </p>

          <h2>3 · Units and disconnected prices</h2>
          <p>
            Some gold tokens are priced per gram (CGO, VNXAU), others per troy ounce. Compared naively they look 97% cheap.
            For any token more than 15% from the seed price, ASSAY tests known denomination factors (31.1035 g/oz, ×10, ×100,
            ×1000 and their inverses) and accepts one if it brings the price within 3%. The token is then compared after
            normalization and labelled. If no factor explains the gap, the token is marked <b>disconnected</b> (grade F) and excluded
            from consensus. ASSAY does not claim which side is right: a disconnected token may track a different share class
            or ratio, or have a stale feed. When two disconnected tokens agree with each other, ASSAY flags a second price
            cluster. Tokens CMC returns without a price are listed as unpriced.
          </p>

          <h2>4 · Grade</h2>
          <table>
            <tbody>
              <tr>
                <th>Part</th>
                <th>Points</th>
                <th>Rule</th>
              </tr>
              <tr>
                <td>Tracking</td>
                <td>40</td>
                <td>Full marks within ±10 bps of consensus, falling linearly to 0 at 200 bps.</td>
              </tr>
              <tr>
                <td>Liquidity</td>
                <td>35</td>
                <td>Log scale of 24h volume: $10k → 0, $50M → 35.</td>
              </tr>
              <tr>
                <td>Size</td>
                <td>15</td>
                <td>Log scale of market cap: $100k → 0, $500M → 15.</td>
              </tr>
              <tr>
                <td>Data</td>
                <td>10</td>
                <td>Price, volume and market cap all reported.</td>
              </tr>
            </tbody>
          </table>
          <p>A ≥ 80 · B ≥ 65 · C ≥ 50 · D ≥ 35 · F below, or disconnected.</p>

          <h2>5 · Spread, concentration, picker</h2>
          <p>
            <b>Spread</b> is max − min deviation among liquid wrappers. <b>Issuer concentration</b> is the
            Herfindahl–Hirschman index of wrapper market cap by issuer (10,000 = a single issuer). The <b>picker</b> ranks
            wrappers for a ticket size by premium to the other wrappers plus a square-root market-impact estimate, σ<sub>daily</sub> ×
            √(order ÷ 24h volume), with σ from the asset&apos;s 7-day hourly CMC history. It is a ranking aid built on public
            aggregates, not a quote.
          </p>

          <h2>6 · History</h2>
          <p>
            For the largest wrappers, ASSAY aligns each token&apos;s hourly price with CMC&apos;s hourly average and reports mean
            premium, standard deviation, worst hour, share of hours within ±25 bps, and weekday vs weekend averages. Weekends
            matter for stocks: the underlying exchange is shut and on-chain tokens are the only market.
          </p>

          <h2>7 · Limits</h2>
          <p>
            CMC prices are aggregates per token, not executable quotes, and are refreshed every minute. Deviations under a few
            bps are noise. ASSAY says nothing about redemption rights, custody or legal structure, which also differ between
            issuers. RWA market pairs would sharpen the liquidity score, but that endpoint returned 1006 (not in plan) for the
            key used here, so liquidity uses 24h volume. Nothing here is investment advice.
          </p>
          <p>
            <Link href="/#scanner">← Back to the scanner</Link>
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
