import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader({ live = true }: { live?: boolean }) {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="ASSAY home">
          <Logo />
        </Link>
        <nav className="nav" aria-label="Main">
          <Link href="/#scanner">Scanner</Link>
          <Link href="/#issuers">Issuers</Link>
          <Link href="/method" className="hide-sm">
            Method
          </Link>
          <Link href="/demo" className="hide-sm">
            Demo
          </Link>
          <a href="https://github.com/duongnq2798/assay-rwa" className="hide-sm">
            Code
          </a>
        </nav>
        <span className={`live-pill ${live ? "" : "snapshot"}`}>
          <i aria-hidden />
          <span>{live ? "CMC live" : "Snapshot"}</span>
        </span>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <p>
            <b>ASSAY</b> grades every tokenized version of a real-world asset against the others, using the
            CoinMarketCap Pro API real-world-asset endpoints.
          </p>
          <p className="muted">
            Built for Build with CMC: API Hackathon, Round 2 (Real World Assets track). Information, not investment advice.
            Market data © CoinMarketCap.
          </p>
        </div>
        <div>
          <p>
            <Link href="/method">Methodology and grading</Link> ·{" "}
            <a href="https://github.com/duongnq2798/assay-rwa">Source on GitHub</a> ·{" "}
            <a href="/api/scan">JSON: /api/scan</a>
          </p>
          <p className="muted">
            Prices are aggregates CMC publishes per token. They are not executable quotes; deviations under a few bps are
            within noise.
          </p>
        </div>
      </div>
    </footer>
  );
}
