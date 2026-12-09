import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AssayStrip } from "@/components/AssayStrip";
import { Picker } from "@/components/Picker";
import { PremiumChart } from "@/components/PremiumChart";
import { Receipts } from "@/components/Receipts";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { WrapperTable } from "@/components/WrapperTable";
import type { AssetAssay } from "@/lib/assay/analytics";
import { loadAsset } from "@/lib/assay/load";
import { bps, pct, typeLabel, usd, utcStamp } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/asset/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return { title: `${slug.toUpperCase()} wrappers` };
}

/** Plain-language findings, each one computed from the numbers on the page. */
function findings(a: AssetAssay): Array<{ text: React.ReactNode; tone?: "hot" | "cold" }> {
  const out: Array<{ text: React.ReactNode; tone?: "hot" | "cold" }> = [];
  if (a.best) {
    out.push({
      text: (
        <>
          Cleanest wrapper: <b>{a.best.symbol}</b> ({a.best.issuerName}), {bps(a.best.deviationBps)} bps from the other wrappers with{" "}
          {usd(a.best.volume24h, { compact: true })} traded in 24h.
        </>
      ),
    });
  }
  if (a.widest && Math.abs(a.widest.deviationBps ?? 0) >= 25) {
    const prem = (a.widest.deviationBps ?? 0) > 0;
    out.push({
      tone: prem ? "hot" : "cold",
      text: (
        <>
          <b>{a.widest.symbol}</b> ({a.widest.issuerName}) trades {Math.abs(a.widest.deviationBps!).toFixed(0)} bps{" "}
          {prem ? "above" : "below"} the other liquid wrappers. {prem ? "Buying it means paying that premium." : "A buyer gets it cheaper, a holder marks it lower."}
        </>
      ),
    });
  }
  if (a.anomalyCount) {
    out.push({
      tone: "hot",
      text: (
        <>
          {a.anomalyCount} token{a.anomalyCount > 1 ? "s are" : " is"} priced far from the volume-weighted consensus, and no denomination
          explains the gap. Read the issuer&apos;s terms (share class, token ratio) before trading {a.anomalyCount > 1 ? "them" : "it"}: either the
          token tracks something else or its price feed is stale.
        </>
      ),
    });
  }
  if (a.normalizedCount) {
    out.push({
      text: (
        <>
          {a.normalizedCount} token{a.normalizedCount > 1 ? "s are" : " is"} quoted in a different unit (e.g. per gram). ASSAY normalizes{" "}
          {a.normalizedCount > 1 ? "them" : "it"} before comparing, so {a.normalizedCount > 1 ? "they don't" : "it doesn't"} look like a 97% discount.
        </>
      ),
    });
  }
  if (a.topIssuer && a.topIssuer.share >= 0.5) {
    out.push({
      text: (
        <>
          Issuer concentration: {a.topIssuer.name} accounts for {pct(a.topIssuer.share)} of wrapper market cap (HHI{" "}
          {a.issuerHhi?.toFixed(0)}). One issuer&apos;s operational problem is most of this market&apos;s problem.
        </>
      ),
    });
  }
  if (a.derivativeGapBps !== null && Math.abs(a.derivativeGapBps) >= 15) {
    out.push({
      text: (
        <>
          Spot wrappers sit {Math.abs(a.derivativeGapBps).toFixed(0)} bps {a.derivativeGapBps < 0 ? "below" : "above"} the derivatives mark CMC
          tracks for this asset.
        </>
      ),
    });
  }
  return out;
}

export default async function AssetPage(props: PageProps<"/asset/[slug]">) {
  const { slug } = await props.params;
  const res = await loadAsset(slug);
  if (!res.ok && res.notFound) notFound();
  if (!res.ok) {
    return (
      <>
        <SiteHeader live={false} />
        <main className="wrap">
          <div className="notice">
            <h3>Could not load {slug} from CoinMarketCap</h3>
            <p>
              {res.error.hint} <span className="muted">({res.error.endpoint}: {res.error.message})</span>
            </p>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const { assay: a, history, sigmaDaily, historyError, receipts } = res.value;
  const facts = findings(a);
  const snapshot = receipts.some((r) => r.source === "snapshot");
  const range = Math.max(
    50,
    Math.min(400, Math.ceil(Math.max(0, ...a.wrappers.filter((w) => w.role === "wrapper").map((w) => Math.abs(w.deviationBps ?? 0))) / 50) * 50),
  );

  return (
    <>
      <SiteHeader live={!snapshot} />
      <main>
        <section className="asset-hero">
          <div className="wrap">
            <div className="crumbs">
              <Link href="/#scanner">Scanner</Link> / {typeLabel(a.assetType)} / {a.symbol}
            </div>
            <div className="asset-title rise">
              <h1 className="display">{a.symbol}</h1>
              <span style={{ fontSize: 18, color: "var(--ink-2)" }}>{a.name}</span>
              <span className="tag">{typeLabel(a.assetType)}</span>
              {a.tradfiVenues.length ? <span className="tag">Also on {a.tradfiVenues.join(", ")}</span> : null}
            </div>
            <div className="ref-grid rise rise-2">
              <div>
                <span className="eyebrow">ASSAY consensus</span>
                <b className="num">{usd(a.consensus)}</b>
                <p>Volume-weighted median of same-unit liquid wrappers</p>
              </div>
              <div>
                <span className="eyebrow">CMC avg tokenized price</span>
                <b className="num">{usd(a.cmcAverage)}</b>
                <p>
                  {a.consensus && a.cmcAverage ? `${bps((a.cmcAverage / a.consensus - 1) * 1e4)} bps vs consensus` : "—"}
                </p>
              </div>
              <div>
                <span className="eyebrow">Derivatives mark</span>
                <b className="num">{usd(a.derivativeMark)}</b>
                <p>{a.derivativeGapBps !== null ? `Consensus ${bps(a.derivativeGapBps)} bps vs mark` : "No derivatives token on CMC"}</p>
              </div>
              <div>
                <span className="eyebrow">Wrappers · spread</span>
                <b className="num">
                  {a.liveWrapperCount} · {a.dispersionBps === null ? "—" : `${a.dispersionBps.toFixed(0)} bps`}
                </b>
                <p>
                  {usd(a.totalMarketCap, { compact: true })} tokenized · {usd(a.totalVolume24h, { compact: true })} 24h
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap two-col">
            <div>
              <span className="eyebrow">The assay · priced {utcStamp(a.lastUpdated)}</span>
              <div style={{ margin: "18px 0 8px" }}>
                <AssayStrip assay={a} width={720} height={70} range={range} labels fluid />
              </div>
              <p className="muted" style={{ fontSize: 12.5, margin: 0 }}>
                Each dot is one issuer&apos;s token, sized by market cap, placed at its premium to the volume-weighted median of the other wrappers. Shaded band = ±10 bps.
                <span className="premium"> Vermilion</span> = premium, <span className="discount">cobalt</span> = discount.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "28px 0 0" }}>
                {facts.map((f, i) => (
                  <li
                    key={i}
                    className="verdict"
                    style={{
                      fontSize: i === 0 ? undefined : 19,
                      fontFamily: i === 0 ? undefined : "var(--font-ui)",
                      lineHeight: 1.45,
                      margin: i === 0 ? "0 0 18px" : "0 0 10px",
                      paddingLeft: i === 0 ? 0 : 14,
                      borderLeft: i === 0 ? 0 : `2px solid ${f.tone === "hot" ? "var(--premium)" : f.tone === "cold" ? "var(--discount)" : "var(--rule)"}`,
                      maxWidth: "60ch",
                    }}
                  >
                    {f.text}
                  </li>
                ))}
              </ul>
            </div>
            <Picker assay={a} sigmaDaily={sigmaDaily} />
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Every wrapper, graded</span>
                <h2 className="display">The ledger</h2>
              </div>
              <p>
                Grade = tracking (40) + liquidity (35) + size (15) + data completeness (10). Hover a grade for its parts. Tokens
                with no live price, and derivatives marks, are listed but not graded. <Link href="/method">How grading works →</Link>
              </p>
            </div>
            <WrapperTable assay={a} />
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Last 7 days · hourly</span>
                <h2 className="display">Does the gap persist?</h2>
              </div>
              <p>
                Each line is a wrapper&apos;s premium to CMC&apos;s average tokenized price, hour by hour. A gap that persists is
                structural (fees, redemption friction, a stale feed). A gap that only opens on weekends is price discovery while
                the underlying market is shut.
              </p>
            </div>
            {historyError ? (
              <div className="notice">
                <h3>History unavailable</h3>
                <p>
                  {historyError.hint} <span className="muted">({historyError.endpoint})</span>
                </p>
              </div>
            ) : (
              <>
                <PremiumChart series={history} />
                <div className="table-scroll" style={{ marginTop: 28 }}>
                  <table className="ledger">
                    <thead>
                      <tr>
                        <th>Token</th>
                        <th className="r">Mean bps</th>
                        <th className="r">Std dev</th>
                        <th className="r">Max |bps|</th>
                        <th className="r">Hours within ±25</th>
                        <th className="r hide-sm">Weekday mean |bps|</th>
                        <th className="r hide-sm">Weekend mean |bps|</th>
                        <th className="r hide-xs">Hours</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((h) => (
                        <tr key={h.cryptoId}>
                          <td>
                            <span className="asset-cell">
                              <b>{h.symbol}</b>
                              <span>{h.issuerName}</span>
                            </span>
                          </td>
                          <td className={`r num ${(h.meanBps ?? 0) > 10 ? "premium" : (h.meanBps ?? 0) < -10 ? "discount" : ""}`}>{bps(h.meanBps)}</td>
                          <td className="r num">{h.stdBps === null ? "—" : h.stdBps.toFixed(1)}</td>
                          <td className="r num">{h.maxAbsBps === null ? "—" : h.maxAbsBps.toFixed(0)}</td>
                          <td className="r num">{pct(h.withinBand)}</td>
                          <td className="r num hide-sm">{h.weekdayMeanAbsBps === null ? "—" : h.weekdayMeanAbsBps.toFixed(1)}</td>
                          <td className="r num hide-sm">{h.weekendMeanAbsBps === null ? "—" : h.weekendMeanAbsBps.toFixed(1)}</td>
                          <td className="r num hide-xs">{h.points.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <Receipts receipts={receipts} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
