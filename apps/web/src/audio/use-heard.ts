import { useEffect, useRef, useState } from "react";
import type { ClipPlayback } from "./use-clip-playback.ts";

/**
 * Calls `onHeard` when a clip that sounded is over: at its end, when the Learner stops it, or when they leave
 * the screen. A clip that never began to sound was not heard, as while it still loads, or when the browser
 * refuses it.
 */
export function useHeard(
  { status, clipTime }: Pick<ClipPlayback, "status" | "clipTime">,
  onHeard: (() => void) | undefined,
): void {
  const latest = useRef(onHeard);
  const isPlaying = status === "playing";
  useEffect(() => {
    if (!isPlaying) return undefined;
    let sounded = false;
    let frame = requestAnimationFrame(look);
    function look() {
      sounded = (clipTime()?.position ?? 0) > 0;
      if (!sounded) frame = requestAnimationFrame(look);
    }
    return () => {
      cancelAnimationFrame(frame);
      if (sounded) latest.current?.();
    };
  }, [clipTime, isPlaying]);
  useEffect(() => {
    latest.current = onHeard;
  }, [onHeard]);
}

/**
 * Whether the clip at `url` failed when the Learner wanted to hear it. It stays so while another clip plays, and
 * goes with another `url`. Whoever goes on then has not met the phrase, unless they heard it at another try.
 */
export function useHasFailed(
  { status }: Pick<ClipPlayback, "status">,
  url: string | undefined,
): boolean {
  const [failed, setFailed] = useState<string | undefined>(undefined);
  if (status === "failed" && failed !== url) setFailed(url);
  return url !== undefined && failed === url;
}
