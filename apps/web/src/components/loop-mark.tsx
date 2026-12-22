export interface LoopMarkProps {
  className?: string;
}

/**
 * The StreetThai loop mark in the low tone (ADR-0004), cropped to the pill for one-line lockups.
 */
export function LoopMark({ className }: LoopMarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-193.5 -221.45 815.15 698.7"
      className={className}
      fill="none"
      stroke="var(--tone-low)"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        strokeWidth={43}
        d="M23.12 17.95 A69.88 69.88 0 0 1 139.75 69.88 L139.75 162.28 A44.72 44.72 0 0 1 95.03 207 L44.72 207 A44.72 44.72 0 0 1 0 162.28 M0 162.28 L0 130.01 M139.75 -66.65 L0 -66.65 A78.26 68.8 0 0 1 139.75 -109.21 M139.75 -66.65 L139.75 -199.95 M234.35 207 L234.35 139.04 C234.35 111.99 254.76 113.04 271.41 91.74 L222.31 69.87 L245.13 33.35 A70.95 70.95 0 0 1 376.25 70.95 L376.25 207 A77.42 77.42 0 0 0 417.22 275.3 C465.46 301.04 519.47 264.2 548.26 233.78 A189.5 189.5 0 0 0 410.65 -86 L258.18 -86 M284.93 293 L17.5 293 A189.5 189.5 0 0 1 -113.55 -33.38"
      />
      <path
        strokeWidth={33.54}
        d="M-4.73 130.01 L-4.73 103.88 M-4.73 103.88 A29.67 29.67 0 0 1 39.78 78.18 A29.67 29.67 0 0 1 39.77 129.57 A29.67 29.67 0 0 1 -4.73 103.88"
      />
    </svg>
  );
}
