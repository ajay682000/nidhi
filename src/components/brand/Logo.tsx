// Nidhi logo: a rupee sign drawn in strokes inside a rounded tile, with a marigold coin.
// The tile and glyph use currentColor, so the mark fits any header it sits in.

type Props = { size?: number; filled?: boolean; className?: string; title?: string };

export function LogoMark({ size = 28, filled = false, className, title }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}
      role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {filled
        ? <rect x="1.5" y="3.5" width="27" height="27" rx="8" fill="currentColor" />
        : <rect x="2.5" y="4.5" width="25" height="25" rx="7.5" stroke="currentColor" strokeWidth="2.2" />}
      <g stroke={filled ? "var(--logo-knock, #fff)" : "currentColor"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.5 11h11M9.5 15h11" />
        <path d="M9.5 11h4a4 4 0 0 1 0 8h-4l8 6.5" />
      </g>
      <circle cx="26" cy="6" r="4.6" fill="#f2a93b" stroke={filled ? "var(--logo-ring, #fff)" : "none"} strokeWidth="1.6" />
      <path d="M24.4 6h3.2" stroke="#8a5a0c" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/** The "← Nidhi" link label used at the top of every calculator page. */
export function BackBrand() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span aria-hidden>←</span>
      <LogoMark size={22} />
      <span style={{ fontWeight: 700, letterSpacing: "0.01em" }}>Nidhi</span>
    </span>
  );
}
