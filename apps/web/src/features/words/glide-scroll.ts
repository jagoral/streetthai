import type { RideMotion } from "../../ride/ride-motion.ts";

/** How long the list and the white fill take to the next word, in ms. */
export const GLIDE_MS = 220;

/**
 * Scrolls `scroller` by `distance` px with the curve and the time of the white fill, or at once with reduced
 * motion. Returns how to stop it where it is.
 */
export function glideScroll(scroller: Element, distance: number, motion: RideMotion): () => void {
  if (distance === 0) return () => {};
  const start = scroller.scrollTop;
  if (motion.reduced()) {
    scroller.scrollTo({ top: start + distance, behavior: "instant" });
    return () => {};
  }
  const startedAt = Number(document.timeline.currentTime);
  let cancel = motion.nextFrame(draw);
  function draw(time: number): void {
    const share = Math.min(1, Math.max(0, time - startedAt) / GLIDE_MS);
    scroller.scrollTo({ top: start + distance * settle(share), behavior: "instant" });
    if (share < 1) cancel = motion.nextFrame(draw);
  }
  return () => cancel();
}

/** How far a row must scroll to stand between `top` and `bottom` of the window, in px. The top goes first. */
export function distanceInto(
  row: Pick<DOMRect, "top" | "bottom">,
  { top, bottom }: Pick<DOMRect, "top" | "bottom">,
): number {
  if (row.top < top) return row.top - top;
  return row.bottom > bottom ? Math.min(row.bottom - bottom, row.top - top) : 0;
}

/** The curve `--ease-settle`, cubic-bezier(0.23, 1, 0.32, 1), solved for its time by halving. */
function settle(time: number): number {
  let [low, high] = [0, 1];
  for (let step = 0; step < 16; step += 1) {
    const middle = (low + high) / 2;
    const at = 3 * (1 - middle) ** 2 * middle * 0.23 + 3 * (1 - middle) * middle ** 2 * 0.32;
    if (at + middle ** 3 < time) low = middle;
    else high = middle;
  }
  return time >= 1 ? 1 : 1 - (1 - low) ** 3;
}
