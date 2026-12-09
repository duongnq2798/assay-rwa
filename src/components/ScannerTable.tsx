"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { AssetAssay } from "@/lib/assay/analytics";
import { bps, pct, typeLabel, usd } from "@/lib/format";
import { AssayStrip } from "./AssayStrip";
import { Grade } from "./Grade";

type SortKey = "dispersion" | "mcap" | "volume" | "wrappers" | "hhi";
type TypeFilter = "all" | "stock" | "etf" | "commodity";

const SORTS: Record<SortKey, (a: AssetAssay) => number> = {
  dispersion: (a) => a.dispersionBps ?? -1,
  mcap: (a) => a.totalMarketCap,
  volume: (a) => a.totalVolume24h,
  wrappers: (a) => a.liveWrapperCount,
  hhi: (a) => a.issuerHhi ?? -1,
};

export function ScannerTable({ assays }: { assays: AssetAssay[] }) {
  const [sort, setSort] = useState<SortKey>("dispersion");
  const [type, setType] = useState<TypeFilter>("all");
  const [multiOnly, setMultiOnly] = useState(true);
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    return assays
      .filter((a) => (type === "all" ? true : a.assetType === type))
      .filter((a) => (multiOnly && !query ? a.liquidWrapperCount >= 2 : true))
      .filter((a) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          a.symbol.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.wrappers.some((w) => w.symbol.toLowerCase().includes(q) || w.issuerName.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => SORTS[sort](b) - SORTS[sort](a));
  }, [assays, sort, type, multiOnly, query]);

  const th = (key: SortKey, label: string, cls = "") => (
    <th className={cls} aria-sort={sort === key ? "descending" : "none"}>
      <button type="button" data-active={sort === key} onClick={() => setSort(key)}>
        {label} {sort === key ? "↓" : ""}
      </button>
    </th>
  );

  return (
    <div>
      <div className="toolbar">
        <div className="seg" role="group" aria-label="Asset type">
          {(["all", "stock", "etf", "commodity"] as TypeFilter[]).map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}>
              {t === "all" ? "All" : typeLabel(t)}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="search"
          placeholder="Search asset, token or issuer"
          aria-label="Search asset, token or issuer"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label className="check">
          <input type="checkbox" checked={multiOnly} onChange={(e) => setMultiOnly(e.target.checked)} />
          Only assets with 2+ liquid wrappers (comparable)
        </label>
        <span className="eyebrow">{rows.length} assets</span>
      </div>
      <div className="table-scroll">
        <table className="ledger">
          <thead>
            <tr>
              <th>Asset</th>
              <th className="hide-sm">Wrappers on the line (±100 bps)</th>
              {th("dispersion", "Spread bps", "r")}
              <th className="hide-xs">Widest</th>
              {th("mcap", "Tokenized cap", "r hide-sm")}
              {th("volume", "24h vol", "r hide-sm")}
              {th("hhi", "Top issuer", "r hide-sm")}
              <th className="r">Best</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.rwaId} className={a.liquidWrapperCount < 2 ? "dim" : undefined}>
                <td>
                  <Link className="asset-cell row-link" href={`/asset/${a.slug}`}>
                    <b>{a.symbol}</b>
                    <span>
                      {a.name} · {typeLabel(a.assetType)} · {a.liveWrapperCount} wrapper{a.liveWrapperCount === 1 ? "" : "s"}
                    </span>
                  </Link>
                </td>
                <td className="hide-sm">
                  <AssayStrip assay={a} />
                </td>
                <td className="r num">
                  <b>{a.dispersionBps === null ? "—" : a.dispersionBps.toFixed(1)}</b>
                </td>
                <td className="hide-xs">
                  {a.widest ? (
                    <span className="num">
                      {a.widest.symbol}{" "}
                      <span className={(a.widest.deviationBps ?? 0) > 0 ? "premium" : "discount"}>{bps(a.widest.deviationBps)}</span>
                    </span>
                  ) : (
                    <span className="muted">—</span>
                  )}
                  {a.anomalyCount ? (
                    <>
                      {" "}
                      <span className="tag hot" title="Wrappers whose price is disconnected from the other wrappers">
                        {a.anomalyCount} disconnected
                      </span>
                    </>
                  ) : null}
                </td>
                <td className="r num hide-sm">{usd(a.totalMarketCap, { compact: true })}</td>
                <td className="r num hide-sm">{usd(a.totalVolume24h, { compact: true })}</td>
                <td className="r hide-sm">
                  {a.topIssuer ? (
                    <span className="num" title={`HHI ${a.issuerHhi?.toFixed(0)}`}>
                      {pct(a.topIssuer.share)} <span className="muted">{a.topIssuer.name.replace(/ Assets$/, "")}</span>
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="r">
                  {a.best ? (
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                      <span className="num hide-xs">{a.best.symbol}</span>
                      <Grade grade={a.best.grade} />
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <p className="muted">No assets match these filters.</p> : null}
      </div>
    </div>
  );
}
