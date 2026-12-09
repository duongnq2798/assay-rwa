import type { ApiReceipt } from "@/lib/cmc/client";
import { utcStamp } from "@/lib/format";

/** Visible evidence of every CMC call behind the current view. */
export function Receipts({ receipts, title = "CMC API receipts for this view" }: { receipts: ApiReceipt[]; title?: string }) {
  const credits = receipts.reduce((s, r) => s + r.creditCount, 0);
  const snapshot = receipts.some((r) => r.source === "snapshot");
  return (
    <details className="receipts" id="receipts">
      <summary>
        <span>
          ▸ {title} · {receipts.length} call{receipts.length === 1 ? "" : "s"}
        </span>
        <span className="muted">
          {credits} credit{credits === 1 ? "" : "s"} when fetched {snapshot ? "· includes snapshot" : ""}
        </span>
      </summary>
      {receipts.map((r, i) => (
        <div className="receipt" key={i}>
          <code>{r.requestLine}</code>
          <span className="meta">
            <span className={`src src-${r.source}`}>{r.source}</span>
          </span>
          <span className="muted">
            Header: X-CMC_PRO_API_KEY: •••• (server-side only) · HTTP {r.httpStatus ?? "n/a"} · CMC elapsed {r.cmcElapsedMs ?? "—"} ms
            {r.fallbackReason ? ` · fallback: ${r.fallbackReason}` : ""}
          </span>
          <span className="meta">
            stamped {utcStamp(r.cmcTimestamp)} · {r.creditCount} cr
          </span>
        </div>
      ))}
    </details>
  );
}
