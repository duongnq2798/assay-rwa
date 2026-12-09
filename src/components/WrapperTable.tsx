import type { AssetAssay } from "@/lib/assay/analytics";
import { bps, pct, usd } from "@/lib/format";
import { Grade } from "./Grade";

function flagClass(f: string) {
  if (/Premium|disconnected|No live price/.test(f)) return "tag hot";
  if (/Discount/.test(f)) return "tag cold";
  if (/Thin|No reported/.test(f)) return "tag warn";
  return "tag";
}

export function WrapperTable({ assay }: { assay: AssetAssay }) {
  return (
    <div className="table-scroll">
      <table className="ledger">
        <thead>
          <tr>
            <th>Grade</th>
            <th>Token · issuer</th>
            <th className="r">Price</th>
            <th className="r">vs consensus (bps)</th>
            <th className="r hide-sm">24h volume</th>
            <th className="r hide-sm">Market cap</th>
            <th className="r hide-sm">Share</th>
            <th className="hide-xs">Findings</th>
          </tr>
        </thead>
        <tbody>
          {assay.wrappers.map((w) => {
            const dev = w.deviationBps;
            const dim = w.role === "derivative" || w.role === "no_price";
            return (
              <tr key={`${w.cryptoId}`} className={dim ? "dim" : undefined}>
                <td>
                  <Grade
                    grade={w.grade}
                    title={
                      w.role === "wrapper"
                        ? `Score ${w.score.toFixed(0)}/100 · tracking ${w.parts.tracking.toFixed(0)}/40 · liquidity ${w.parts.liquidity.toFixed(0)}/35 · size ${w.parts.size.toFixed(0)}/15 · data ${w.parts.data.toFixed(0)}/10`
                        : undefined
                    }
                  />
                </td>
                <td>
                  <span className="asset-cell">
                    <b>
                      <a href={`https://coinmarketcap.com/currencies/id/${w.cryptoId}/`} style={{ textDecoration: "none" }} title="CMC crypto_id">
                        {w.symbol}
                      </a>
                    </b>
                    <span>
                      {w.issuerName} · id {w.cryptoId}
                    </span>
                  </span>
                </td>
                <td className="r num">
                  {usd(w.price)}
                  {w.unitFactor !== 1 && w.normalizedPrice ? (
                    <div className="muted" style={{ fontSize: 11 }}>
                      ≙ {usd(w.normalizedPrice)}
                    </div>
                  ) : null}
                </td>
                <td className="r num">
                  {dev === null ? (
                    <span className="muted">—</span>
                  ) : (
                    <b className={Math.abs(dev) <= 10 ? "" : dev > 0 ? "premium" : "discount"} style={{ fontWeight: 500 }}>
                      {bps(dev)}
                    </b>
                  )}
                </td>
                <td className="r num hide-sm">{usd(w.volume24h, { compact: true })}</td>
                <td className="r num hide-sm">{usd(w.marketCap, { compact: true })}</td>
                <td className="r num hide-sm">{pct(w.mcapShare)}</td>
                <td className="hide-xs">
                  <div className="flags">
                    {w.flags.length ? w.flags.map((f) => <span key={f} className={flagClass(f)}>{f}</span>) : <span className="muted">Clean</span>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
