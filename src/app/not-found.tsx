import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="wrap" style={{ padding: "96px var(--gutter)" }}>
        <span className="eyebrow">404</span>
        <h1 className="display" style={{ fontSize: 72, margin: "12px 0" }}>
          Nothing to assay here.
        </h1>
        <p className="muted">CMC does not list a real-world asset with that slug.</p>
        <p>
          <Link href="/#scanner">Back to the scanner →</Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
