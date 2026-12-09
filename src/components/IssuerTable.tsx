import type { IssuerRow } from "@/lib/assay/analytics";
import { pct, usd } from "@/lib/format";
import type { RwaIssuer } from "@/lib/cmc/types";

export function IssuerTable({ rows, directory }: { rows: IssuerRow[]; directory: RwaIssuer[] }) {
  const dir = new Map(directory.map((d) => [d.name, d]));
  return (
    <div className="table-scroll">
      <table className="ledger">
        <thead>
          <tr>
            <th>Issuer</th>
            <th className="r">Wrappers seen</th>
            <th className="r hide-sm">Catalogue (CMC)</th>
            <th className="r">Wrapper cap</th>
            <th className="r hide-sm">24h vol</th>
            <th className="r">Median |dev| bps</th>
            <th className="r">Within ±25 bps</th>
            <th className="r hide-xs">Disconnected / unpriced</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const d = dir.get(r.issuerName);
            const hit = r.withinBand;
            return (
              <tr key={r.issuerName}>
                <td>
                  <span className="asset-cell">
                    <b>{r.issuerName}</b>
                    <span>{d?.website ? new URL(d.website).hostname.replace(/^www\./, "") : `${r.assets} assets`}</span>
                  </span>
                </td>
                <td className="r num">{r.wrappers}</td>
                <td className="r num hide-sm">{d ? d.num_tokens : "—"}</td>
                <td className="r num">{usd(r.marketCap, { compact: true })}</td>
                <td className="r num hide-sm">{usd(r.volume24h, { compact: true })}</td>
                <td className="r num">{r.medianAbsDevBps === null ? "—" : r.medianAbsDevBps.toFixed(1)}</td>
                <td className="r num">
                  {hit === null ? (
                    "—"
                  ) : (
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "center", justifyContent: "flex-end" }}>
                      <span style={{ width: 60, height: 4, background: "var(--paper-3)", position: "relative", display: "inline-block" }}>
                        <span style={{ position: "absolute", inset: 0, width: `${hit * 100}%`, background: hit >= 0.8 ? "var(--ink)" : "var(--premium)" }} />
                      </span>
                      {pct(hit)}
                    </span>
                  )}
                </td>
                <td className="r num hide-xs">
                  {r.anomalies ? <span className="premium">{r.anomalies}</span> : 0} / {r.noPrice}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
