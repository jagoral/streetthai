/**
 * Reads the learner's reduced-motion setting at the moment motion starts, so a change made while
 * the app is open applies to the next animation.
 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
