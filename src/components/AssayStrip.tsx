import type { AssetAssay } from "@/lib/assay/analytics";

/**
 * The assay strip: one horizontal line per asset. The tick is consensus; each dot is a
 * wrapper token, placed by its deviation in basis points and sized by market cap.
 * Vermilion = premium, cobalt = discount, ink = inside ±10 bps.
 */
export function AssayStrip({
  assay,
  width = 220,
  height = 26,
  range = 100,
  labels = false,
  fluid = false,
}: {
  assay: AssetAssay;
  width?: number;
  height?: number;
  range?: number;
  labels?: boolean;
  fluid?: boolean;
}) {
  const pad = labels ? 34 : 6;
  const mid = height / 2 + (labels ? 4 : 0);
  const x = (b: number) => {
    const c = Math.max(-range, Math.min(range, b));
    return pad + ((c + range) / (2 * range)) * (width - 2 * pad);
  };
  const dots = assay.wrappers.filter((w) => w.role === "wrapper" && w.deviationBps !== null);
  const maxCap = Math.max(1, ...dots.map((d) => d.marketCap ?? 0));
  const ticks = labels ? [-range, -range / 2, 0, range / 2, range] : [-range, 0, range];
  const band = x(10) - x(-10);

  return (
    <svg
      className="strip"
      width={fluid ? "100%" : width}
      height={fluid ? undefined : height + (labels ? 18 : 0)}
      style={fluid ? { display: "block", height: "auto" } : undefined}
      viewBox={`0 0 ${width} ${height + (labels ? 18 : 0)}`}
      role="img"
      aria-label={`${assay.symbol}: ${dots.length} wrappers placed by premium to the other wrappers, range ±${range} bps`}
    >
      <rect className="band" x={x(-10)} y={mid - 7} width={band} height={14} />
      <line className="axis" x1={pad} x2={width - pad} y1={mid} y2={mid} />
      {ticks.map((t) => (
        <g key={t}>
          <line className={t === 0 ? "center" : "tick"} x1={x(t)} x2={x(t)} y1={mid - (t === 0 ? 9 : 4)} y2={mid + (t === 0 ? 9 : 4)} />
          {labels ? (
            <text x={x(t)} y={height + 14} textAnchor="middle">
              {t > 0 ? `+${t}` : t}
            </text>
          ) : null}
        </g>
      ))}
      {dots.map((d, i) => {
        const dev = d.deviationBps as number;
        const r = 2.5 + 5.5 * Math.sqrt((d.marketCap ?? 0) / maxCap);
        const color = Math.abs(dev) <= 10 ? "var(--ink)" : dev > 0 ? "var(--premium)" : "var(--discount)";
        const clipped = Math.abs(dev) > range;
        return (
          <g key={d.cryptoId} className="strip-dot" style={{ animationDelay: `${i * 40}ms`, ["--from" as string]: `${(width / 2 - x(dev)) * 0.6}px` }}>
            <circle cx={x(dev)} cy={mid} r={r} fill={color} fillOpacity={0.85} stroke="var(--paper)" strokeWidth={1}>
              <title>{`${d.symbol} (${d.issuerName}): ${dev > 0 ? "+" : ""}${dev.toFixed(1)} bps`}</title>
            </circle>
            {clipped ? (
              <text x={x(dev) + (dev > 0 ? 6 : -6)} y={mid - 8} textAnchor={dev > 0 ? "end" : "start"} style={{ fill: color }}>
                {dev > 0 ? "›" : "‹"}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
