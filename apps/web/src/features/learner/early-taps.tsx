import { useRouteContext } from "@tanstack/react-router";
import { EarlyTapSound, useEarlyTap } from "../../audio/early-tap-sound.tsx";
import { useLearner } from "./use-learner-voice.ts";

/**
 * Lets a tap on Play or Show (`data-practice`) count although the app does not run yet. Put it once on a page with lines,
 * before them. Whoever has to choose a polite word first is asked for it, and their tap is forgotten.
 */
export function EarlyTaps() {
  const { db } = useRouteContext({ from: "__root__" });
  const { isKnown, voice } = useLearner(db);
  useEarlyTap(isKnown ? voice !== undefined : undefined);
  return <EarlyTapSound />;
}
