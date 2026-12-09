import Link from "next/link";
import { AssayStrip } from "@/components/AssayStrip";
import { IssuerTable } from "@/components/IssuerTable";
import { Receipts } from "@/components/Receipts";
import { ScannerTable } from "@/components/ScannerTable";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { loadScan } from "@/lib/assay/load";
import { bps, utcStamp } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const scan = await loadScan();

  if (!scan.ok) {
    return (
      <>
        <SiteHeader live={false} />
        <main className="wrap">
          <div className="notice">
            <h3>CoinMarketCap data is unavailable right now</h3>
            <p>
              {scan.error.hint} <span className="muted">({scan.error.endpoint || "request"}: {scan.error.message})</span>
            </p>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const { assays, issuers, issuerDirectory, universeSize, receipts } = scan.value;
  const comparable = assays.filter((a) => a.liquidWrapperCount >= 2);
  const headline =
    comparable
      .filter((a) => a.totalMarketCap >= 5_000_000 && a.dispersionBps !== null)
      .sort((a, b) => (b.dispersionBps ?? 0) - (a.dispersionBps ?? 0))[0] ?? null;
  const wrappers = assays.flatMap((a) => a.wrappers.filter((w) => w.role !== "derivative"));
  const broken = wrappers.filter((w) => w.role === "anomaly" || w.role === "no_price").length;
  const normalized = assays.reduce((s, a) => s + a.normalizedCount, 0);
  const snapshot = receipts.some((r) => r.source === "snapshot");
  const stamp = receipts.find((r) => r.endpoint.includes("quotes/latest"))?.cmcTimestamp ?? null;

  return (
    <>
      <SiteHeader live={!snapshot} />
      <main>
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="rise">
              <span className="eyebrow">Tokenized asset wrapper intelligence · CMC RWA data · {utcStamp(stamp)}</span>
              <h1 className="display">
                Same asset.
                <br />
                <em>Different price.</em>
              </h1>
              <p className="hero-lede">
                Gold, Nvidia and the S&amp;P 500 now trade on-chain as dozens of tokens from different issuers. ASSAY checks
                every one against the others and tells you which token actually tracks, which one you can trade size in,
                and which one has come loose from the asset it claims to track.
              </p>
            </div>
            {headline ? (
              <Link href={`/asset/${headline.slug}`} className="hero-callout rise rise-2" style={{ textDecoration: "none", display: "block" }}>
                <span className="eyebrow">Widest live gap · assets over $5M tokenized</span>
                <div className="callout-figure display">
                  {headline.dispersionBps!.toFixed(0)}
                  <small>bps</small>
                </div>
                <p style={{ margin: "0 0 12px", color: "var(--ink-2)" }}>
                  between the cheapest and dearest liquid <b>{headline.name}</b> token. Widest:{" "}
                  <span className="num">
                    {headline.widest?.symbol} ({headline.widest?.issuerName}){" "}
                    <span className={(headline.widest?.deviationBps ?? 0) > 0 ? "premium" : "discount"}>
                      {bps(headline.widest?.deviationBps)} bps
                    </span>
                  </span>
                </p>
                <AssayStrip assay={headline} width={360} height={36} labels fluid />
                <p className="eyebrow" style={{ margin: "12px 0 0" }}>
                  Open the assay →
                </p>
              </Link>
            ) : null}
          </div>
          <div className="wrap">
            <div className="stat-row rise rise-3">
              <div className="stat">
                <span className="eyebrow">RWA assets on CMC</span>
                <b className="num">{universeSize.toLocaleString("en-US")}</b>
              </div>
              <div className="stat">
                <span className="eyebrow">Wrappers assayed now</span>
                <b className="num">{wrappers.length}</b>
              </div>
              <div className="stat">
                <span className="eyebrow">Disconnected or unpriced</span>
                <b className="num premium">{broken}</b>
              </div>
              <div className="stat">
                <span className="eyebrow">Unit mismatches fixed</span>
                <b className="num">{normalized}</b>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="scanner">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">01 · Dispersion scanner</span>
                <h2 className="display">Where wrappers disagree</h2>
              </div>
              <p>
                The top 100 tokenized assets by tokenized market cap, each with every issuer&apos;s token placed on one line.
                Each dot sits at its premium to the volume-weighted median of the other wrappers for that asset. Spread is the gap between the cheapest and dearest token
                with more than $50k of daily volume. Click an asset for its full assay.
              </p>
            </div>
            <ScannerTable assays={assays} />
          </div>
        </section>

        <section className="section" id="issuers">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">02 · Issuer report card</span>
                <h2 className="display">Who tracks the underlying</h2>
              </div>
              <p>
                Every issuer&apos;s tokens across the same 100 assets: how far their liquid tokens sit from the other wrappers, how
                often they stay within ±25 bps, and how many are disconnected or unpriced. Catalogue counts come from CMC&apos;s
                issuer directory.
              </p>
            </div>
            <IssuerTable rows={issuers} directory={issuerDirectory} />
            <Receipts receipts={receipts} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
