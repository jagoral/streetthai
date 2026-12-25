import { useCallback, useEffect, useState } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { afterTime } from "./after-time.ts";

export interface Heard {
  readonly isHeard: boolean;
  /** Give it to `useClipPlayback` as `onEnd`. */
  readonly hear: () => void;
}

/** Whether a clip came to its end once. */
export function useHeard(): Heard {
  const [isHeard, setIsHeard] = useState(false);
  const hear = useCallback(() => setIsHeard(true), []);
  return { isHeard, hear };
}

export interface LostEndOptions extends Heard {
  readonly isSounding: boolean;
  readonly clipTime: ClipPlayback["clipTime"];
  readonly motion: RideMotion;
}

/** Counts a clip as heard also when the browser never reports its end. */
export function useLostEnd({ isHeard, hear, isSounding, clipTime, motion }: LostEndOptions): void {
  useEffect(() => {
    const clip = isSounding && !isHeard ? clipTime() : undefined;
    if (clip === undefined) return;
    const left = (clip.length - clip.position) * 1000;
    return afterTime(motion, left + lostEndAfter, hear);
  }, [clipTime, hear, isHeard, isSounding, motion]);
}

/** How long after its length a clip counts as heard when its end is never reported, in ms. */
const lostEndAfter = 2000;
