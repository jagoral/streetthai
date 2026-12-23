import { prefersReducedMotion } from "../lib/reduced-motion.ts";

/** What a ride needs from the browser to move, so tests can step its frames by hand. */
export interface RideMotion {
  /** Whether the learner asks for less motion. Read once, when a phrase starts to play. */
  reduced(): boolean;
  /** Calls `draw` once, on the next frame, with that frame's time in ms. Returns how to cancel it. */
  nextFrame(draw: (time: number) => void): () => void;
}

export const browserMotion: RideMotion = {
  reduced: prefersReducedMotion,
  nextFrame(draw) {
    const frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  },
};
