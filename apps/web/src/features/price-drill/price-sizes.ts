import type { StageWindow } from "../../stage/stage-window.ts";

/** The value for this window among four: from 1024, 1200, 1400 and 1800 frame px. */
export function byWindow<Value>(
  { width }: StageWindow,
  [small, snug, roomy, grand]: readonly [Value, Value, Value, Value],
): Value {
  if (width < 1200) return small;
  if (width < 1400) return snug;
  return width < 1800 ? roomy : grand;
}

/** The width of the drill beside the rail, in frame px. */
export function drillWidth(window: StageWindow): number {
  return Math.min(widest, window.width - railWidth - 2 * byWindow(window, [40, 56, 56, 88]));
}

/** Frame px as a CSS length that grows with the browser's font size. */
export function rem(framePx: number): string {
  return `${framePx / 16}rem`;
}

const railWidth = 96;
const widest = 1660;
