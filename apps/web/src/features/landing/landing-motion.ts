import { prefersReducedMotion } from "../../lib/reduced-motion.ts";

/** What the landing page needs from the browser to move, so tests can hold every moment still. */
export interface LandingMotion {
  /** Whether the visitor asks for less motion. Read once, with each choice. */
  reduced(): boolean;
  animate(element: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions): Animation;
}

export const browserLandingMotion: LandingMotion = {
  reduced: prefersReducedMotion,
  animate: (element, keyframes, options) => element.animate(keyframes, options),
};
