import type { RideMotion } from "../../ride/ride-motion.ts";

/** Calls `run` once `ms` have passed on the frames of `motion`. Returns how to cancel it. */
export function afterTime(motion: RideMotion, ms: number, run: () => void): () => void {
  let start: number | undefined;
  let cancel: () => void;
  const wait = (time: number) => {
    start ??= time;
    if (time - start >= ms) run();
    else cancel = motion.nextFrame(wait);
  };
  cancel = motion.nextFrame(wait);
  return () => cancel();
}
