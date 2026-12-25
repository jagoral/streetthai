import { useCallback, useEffect, useRef } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { afterTime } from "./after-time.ts";

/**
 * For the end of a run, as `takes` of `useStageKeys`: Enter works only once a quick double press on the last
 * Next is over. It works from that frame on, without waiting until the page is drawn again.
 */
export function useLateEnter(motion: RideMotion): (key: string) => boolean {
  const isOver = useRef(false);
  useEffect(
    () =>
      afterTime(motion, doublePress, () => {
        isOver.current = true;
      }),
    [motion],
  );
  return useCallback((key) => key !== "Enter" || isOver.current, []);
}

/** How long after the last Next another Enter still belongs to it, in ms. */
const doublePress = 500;
