import type { RouterHistory } from "@tanstack/react-router";
import type { LearnerVoiceStore } from "../../db/learner-voice-store.ts";
import { withoutSlash } from "../../lib/shown-path.ts";
import { landingPaths } from "./landing-marks.tsx";

/**
 * `/` is the landing page until somebody has started. Whoever goes there from a page inside the app wants *Today*, so
 * that counts as the start too. The browser's Back still leads to the landing page.
 */
export function startOnWayToLearn(
  history: RouterHistory,
  learner: Pick<LearnerVoiceStore, "read" | "start">,
): () => void {
  let from = withoutSlash(history.location.pathname);
  return history.subscribe(({ location, action }) => {
    const isLink = action.type === "PUSH" || action.type === "REPLACE";
    const isInApp = !landingPaths.has(from);
    from = withoutSlash(location.pathname);
    if (isLink && isInApp && from === "/" && !learner.read().hasStarted) learner.start();
  });
}
