import { useEffect, useLayoutEffect, useRef } from "react";
import type { ClipPlaybackStatus } from "./use-clip-playback.ts";

/**
 * Calls `onHeard` when a clip that sounded is over: at its end, when the Learner stops it, or when they leave
 * the screen. A clip that could not load was not heard.
 */
export function useHeard(status: ClipPlaybackStatus, onHeard: (() => void) | undefined): void {
  const last = useRef({ status, onHeard });
  const isSounding = status === "playing";
  useLayoutEffect(() => {
    last.current.status = status;
  }, [status]);
  useEffect(() => {
    if (!isSounding) return undefined;
    const { current } = last;
    return () => {
      if (current.status !== "failed") current.onHeard?.();
    };
  }, [isSounding]);
  useEffect(() => {
    last.current.onHeard = onHeard;
  }, [onHeard]);
}
