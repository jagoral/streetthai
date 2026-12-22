import { strokeMaster } from "../lib/loop-mark-strokes.ts";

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
      {strokeMaster.map(({ width, paths }) => (
        <path key={width} strokeWidth={width} d={paths.join(" ")} />
      ))}
    </svg>
  );
}
