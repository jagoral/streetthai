import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";

/** The time that a talk counts by, so that a test can let it pass by hand. */
export interface TalkClock extends RideMotion {
  /** In ms, from any start. It never goes back. */
  now(): number;
}

export const browserClock: TalkClock = { ...browserMotion, now: () => performance.now() };
