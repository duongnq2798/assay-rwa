"use client";

import { useMemo, useState } from "react";
import { pickWrapper, type AssetAssay } from "@/lib/assay/analytics";
import { bps, pct } from "@/lib/format";
import { Grade } from "./Grade";

const PRESETS = [1_000, 25_000, 250_000, 2_500_000];
const DEFAULT_SIGMA = 0.02;

export function Picker({ assay, sigmaDaily }: { assay: AssetAssay; sigmaDaily: number | null }) {
  const [amount, setAmount] = useState(25_000);
  const sigma = sigmaDaily ?? DEFAULT_SIGMA;
  const picks = useMemo(() => pickWrapper(assay, Math.max(0, amount || 0), sigma), [assay, amount, sigma]);
  const maxCost = Math.max(1, ...picks.map((p) => Math.abs(p.entryCostBps)));

  return (
    <div className="panel">
      <span className="eyebrow">Wrapper picker</span>
      <h3 className="display" style={{ fontSize: 30, margin: "6px 0 0" }}>
        Buying {assay.symbol} on-chain?
      </h3>
      <label htmlFor="amt" className="muted" style={{ fontSize: 13, display: "block", marginTop: 12 }}>
        Ticket size (USD)
      </label>
      <div className="picker-input">
        <span>$</span>
        <input
          id="amt"
          inputMode="numeric"
          value={amount ? amount.toLocaleString("en-US") : ""}
          onChange={(e) => setAmount(Number(e.target.value.replace(/[^0-9]/g, "")) || 0)}
          aria-describedby="picker-note"
        />
      </div>
      <div className="presets" role="group" aria-label="Preset sizes">
        {PRESETS.map((p) => (
          <button key={p} type="button" aria-pressed={amount === p} onClick={() => setAmount(p)}>
            {p >= 1e6 ? `$${p / 1e6}M` : `$${p / 1e3}K`}
          </button>
        ))}
      </div>
      {picks.length === 0 ? (
        <p className="muted">No wrapper with reported volume to rank.</p>
      ) : (
        <ol className="pick-list">
          {picks.slice(0, 6).map((p, i) => (
            <li key={p.wrapper.cryptoId}>
              <span className="pick-rank">{i + 1}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <b>{p.wrapper.symbol}</b>
                  <span className="muted" style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.wrapper.issuerName}
                  </span>
                </div>
                <div className="muted num" style={{ fontSize: 11.5 }}>
                  premium {bps(p.wrapper.deviationBps)} · impact ~{p.impactBps.toFixed(1)} · {pct(p.participation, p.participation < 0.01 ? 2 : 1)} of 24h vol
                </div>
                {p.warning ? <div className="tag warn" style={{ marginTop: 4 }}>{p.warning}</div> : null}
                <div className="pick-bar">
                  <i className={p.entryCostBps > 0 ? "prem" : ""} style={{ width: `${(Math.abs(p.entryCostBps) / maxCost) * 100}%` }} />
                </div>
              </div>
              <div className="pick-cost">
                <b className={p.entryCostBps > 10 ? "premium" : p.entryCostBps < -10 ? "discount" : ""}>{bps(p.entryCostBps)}</b>
                <div className="muted" style={{ fontSize: 11 }}>
                  est. bps
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <p id="picker-note" className="muted" style={{ fontSize: 12, margin: "12px 0 0" }}>
        Estimated entry cost = premium to the other wrappers + square-root impact (σ<sub>daily</sub> {pct(sigma, 2)}
        {sigmaDaily ? " from CMC 7-day hourly history" : " default; history unavailable"} × √(order ÷ 24h volume)). An estimate from
        public aggregates, not an order-book quote. Grade of top pick:{" "}
        {picks[0] ? <Grade grade={picks[0].wrapper.grade} /> : "—"}
      </p>
    </div>
  );
}
