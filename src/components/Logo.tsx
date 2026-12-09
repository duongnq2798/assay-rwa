/**
 * The ASSAY mark: a reference ring with its true centre ticked, and one dot that
 * sits slightly off it. Every tokenized asset is that dot: close to the thing it
 * represents, never exactly on it. ASSAY measures the gap.
 */
export function LogoMark({ size = 28, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <circle cx="16" cy="16" r="12.6" fill="none" stroke="currentColor" strokeWidth="3" />
      <line x1="16" y1="12.4" x2="16" y2="19.6" stroke="currentColor" strokeWidth="1.6" />
      <circle className="brand-dot" cx="20.6" cy="12.2" r="3.9" fill="var(--premium, #d9441c)" />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="brand-inner" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <LogoMark size={size} />
      <span className="wordmark">ASSAY</span>
    </span>
  );
}
