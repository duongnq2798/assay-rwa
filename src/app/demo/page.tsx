import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Demo video",
  description: "A 3-minute tour of ASSAY: every tokenized wrapper of an asset, graded on live CoinMarketCap RWA data.",
};

export default function Demo() {
  return (
    <>
      <SiteHeader />
      <main className="wrap" style={{ paddingBottom: 96 }}>
        <section className="asset-hero" style={{ borderBottom: 0 }}>
          <span className="eyebrow">Demo · 3 min 22 s</span>
          <h1 className="display" style={{ fontSize: "clamp(40px, 6vw, 80px)", margin: "12px 0 24px" }}>
            Same asset. <em className="premium">Different price.</em>
          </h1>
          <video
            controls
            preload="metadata"
            poster="/video/poster.jpg"
            style={{ width: "100%", display: "block", background: "var(--ink)", border: "1px solid var(--ink)" }}
          >
            <source src="/video/assay-demo.mp4" type="video/mp4" />
            <track kind="captions" src="/video/assay-demo.vtt" srcLang="en" label="English" default />
            Your browser cannot play this video. <a href="/video/assay-demo.mp4">Download the MP4</a>.
          </video>
        </section>
        <article className="prose">
          <p>
            Real footage of this site, recorded from the live deployment on 9 Dec 2026. The opening uses public-domain woodcuts from
            Agricola&apos;s <i>De re metallica</i> (1556) and freely licensed photos from Wikimedia Commons. The news timeline is sourced to
            the issuers&apos; own announcements. Voice: ElevenLabs (Eric, Eleven v3). Music: Eleven Music.
          </p>
          <p>
            Also on <a href="https://youtu.be/TPZzQWC1694">YouTube</a>. Sources and image credits:{" "}
            <a href="https://github.com/duongnq2798/assay-rwa/blob/main/docs/video/assets/RESEARCH.md">RESEARCH.md</a> ·{" "}
            <a href="https://github.com/duongnq2798/assay-rwa/blob/main/docs/video/assets/CREDITS.md">CREDITS.md</a>. Try it yourself:{" "}
            <Link href="/">the scanner</Link>, <Link href="/asset/gold">gold</Link>, <Link href="/asset/nvidia">Nvidia</Link>.
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
