"use client";

import { useMemo, useRef, useState } from "react";
import type { PremiumStats } from "@/lib/assay/analytics";
import { bps, utcStamp } from "@/lib/format";

const COLORS = ["#16140f", "#d9441c", "#2747c9", "#a66a00", "#2f6b48", "#7a3e6e", "#5a6b7a", "#9c4a23"];
const W = 920;
const H = 300;
const M = { t: 14, r: 16, b: 28, l: 44 };

/**
 * Premium of each wrapper vs CMC's cross-wrapper average, hourly, last 7 days.
 * Shaded columns are weekends (UTC), when the underlying stock market is closed
 * and on-chain tokens are the only place price discovery happens.
 */
export function PremiumChart({ series }: { series: PremiumStats[] }) {
  const [hidden, setHidden] = useState<Set<number>>(new Set());
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);

  const { times, x, y, yMax, weekends, paths } = useMemo(() => {
    const ts = Array.from(new Set(series.flatMap((s) => s.points.map((p) => p.t)))).sort();
    const t0 = Date.parse(ts[0] ?? new Date().toISOString());
    const t1 = Date.parse(ts[ts.length - 1] ?? new Date().toISOString());
    const span = Math.max(1, t1 - t0);
    const xf = (t: string) => M.l + ((Date.parse(t) - t0) / span) * (W - M.l - M.r);
    const all = series
      .filter((s) => !hidden.has(s.cryptoId))
      .flatMap((s) => s.points.map((p) => Math.abs(p.bps)))
      .sort((a, b) => a - b);
    const p98 = all.length ? all[Math.floor(all.length * 0.98)] : 25;
    const raw = p98 * 1.15;
    // Round the y-range so the half-way gridlines land on whole numbers.
    const ym = raw <= 25 ? 25 : raw <= 50 ? 50 : raw <= 100 ? 100 : Math.ceil(raw / 100) * 100;
    const yf = (b: number) => M.t + ((ym - Math.max(-ym, Math.min(ym, b))) / (2 * ym)) * (H - M.t - M.b);
    const wk: Array<[number, number]> = [];
    let start: number | null = null;
    for (let t = t0; t <= t1; t += 3600_000) {
      const d = new Date(t).getUTCDay();
      const we = d === 0 || d === 6;
      if (we && start === null) start = t;
      if (!we && start !== null) {
        wk.push([start, t]);
        start = null;
      }
    }
    if (start !== null) wk.push([start, t1]);
    const ps = series.map((s) =>
      s.points.map((p, i) => `${i ? "L" : "M"}${xf(p.t).toFixed(1)},${yf(p.bps).toFixed(1)}`).join(""),
    );
    return {
      times: ts,
      x: xf,
      y: yf,
      yMax: ym,
      weekends: wk.map(([a, b]) => [M.l + ((a - t0) / span) * (W - M.l - M.r), M.l + ((b - t0) / span) * (W - M.l - M.r)]),
      paths: ps,
    };
  }, [series, hidden]);

  if (!series.length) return <p className="muted">No hourly history returned for these wrappers.</p>;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = ref.current;
    if (!svg || !times.length) return;
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bestD = Infinity;
    times.forEach((t, i) => {
      const d = Math.abs(x(t) - px);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    setHover(best);
  };

  const ht = hover !== null ? times[hover] : null;
  const yTicks = [-yMax, -yMax / 2, 0, yMax / 2, yMax];
  const days = Array.from(new Set(times.map((t) => t.slice(0, 10))));

  return (
    <div className="chart-wrap">
      <svg
        ref={ref}
        className="chart"
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Hourly premium of each wrapper versus CMC average over the last 7 days"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        style={{ touchAction: "pan-y" }}
      >
        {weekends.map(([a, b], i) => (
          <rect key={i} className="weekend" x={a} y={M.t} width={Math.max(0, b - a)} height={H - M.t - M.b} />
        ))}
        {yTicks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? "zero" : "grid"} x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} />
            <text x={M.l - 6} y={y(t) + 3.5} textAnchor="end">
              {t > 0 ? `+${t}` : t}
            </text>
          </g>
        ))}
        {days.map((d) => {
          const t = `${d}T00:00:00.000Z`;
          const xx = x(t);
          if (xx < M.l || xx > W - M.r) return null;
          return (
            <text key={d} x={xx + 3} y={H - 10}>
              {new Date(t).toLocaleDateString("en-US", { weekday: "short", day: "numeric", timeZone: "UTC" })}
            </text>
          );
        })}
        {series.map((s, i) =>
          hidden.has(s.cryptoId) ? null : (
            <path
              key={s.cryptoId}
              className="series"
              d={paths[i]}
              stroke={COLORS[i % COLORS.length]}
              strokeDasharray={i >= 4 ? "4 3" : undefined}
            />
          ),
        )}
        {ht ? <line x1={x(ht)} x2={x(ht)} y1={M.t} y2={H - M.b} stroke="var(--ink)" strokeDasharray="2 3" /> : null}
      </svg>
      {ht ? (
        <div
          className="tooltip"
          style={{
            left: `${(x(ht) / W) * 100}%`,
            top: "45%",
            // Flip to the left of the cursor in the right part of the chart so it never leaves the frame.
            transform: x(ht) > W * 0.6 ? "translate(calc(-100% - 12px), -50%)" : undefined,
          }}
        >
          <div style={{ marginBottom: 4, opacity: 0.7 }}>{utcStamp(ht)}</div>
          {series.map((s, i) => {
            if (hidden.has(s.cryptoId)) return null;
            const p = s.points.find((pp) => pp.t === ht);
            return (
              <div key={s.cryptoId}>
                <span style={{ color: COLORS[i % COLORS.length] === "#16140f" ? "#f2eee4" : COLORS[i % COLORS.length], filter: "brightness(1.6)" }}>
                  {s.symbol}
                </span>
                <span>{p ? bps(p.bps) : "—"}</span>
              </div>
            );
          })}
        </div>
      ) : null}
      <div className="chart-legend">
        {series.map((s, i) => (
          <button
            key={s.cryptoId}
            type="button"
            aria-pressed={!hidden.has(s.cryptoId)}
            onClick={() =>
              setHidden((h) => {
                const n = new Set(h);
                if (n.has(s.cryptoId)) n.delete(s.cryptoId);
                else n.add(s.cryptoId);
                return n;
              })
            }
          >
            <i style={{ background: COLORS[i % COLORS.length] }} />
            {s.symbol} <span className="muted">{s.issuerName.replace(/ Assets$/, "")}</span>
          </button>
        ))}
        <span className="muted" style={{ fontSize: 12 }}>
          <span style={{ display: "inline-block", width: 12, height: 10, background: "var(--paper-2)", border: "1px solid var(--rule)", verticalAlign: "middle" }} />{" "}
          weekend (UTC)
        </span>
      </div>
    </div>
  );
}
