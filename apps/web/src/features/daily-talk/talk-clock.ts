import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";

/** The time that a talk counts by, so that a test can let it pass by hand. */
export interface TalkClock extends RideMotion {
  /** In ms, from any start. It never goes back. */
  now(): number;
}

export const browserClock: TalkClock = { ...browserMotion, now: () => performance.now() };

/** Calls `draw` on every frame from the next one on, until the function that it gives back is called. */
export function eachFrame(clock: TalkClock, draw: () => void): () => void {
  let isOver = false;
  let cancel = clock.nextFrame(next);
  function next() {
    draw();
    if (!isOver) cancel = clock.nextFrame(next);
  }
  return () => {
    isOver = true;
    cancel();
  };
}
