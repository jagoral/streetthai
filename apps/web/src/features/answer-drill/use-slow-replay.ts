import { useEffect, useRef, useState } from "react";
import type { ClipPlaybackOptions, ClipPlaybackStatus } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";

export interface SlowReplay {
  readonly isSlower: boolean;
  /** Turning it on plays the line slowly from its beginning, also while it already plays. */
  readonly onSlowerChange: (isSlower: boolean) => void;
  /** Lets the next clip wait for Play, as after a change of the voice. */
  readonly rest: () => void;
  /** What `useClipPlayback` needs for it. */
  readonly options: Required<Pick<ClipPlaybackOptions, "autoPlay" | "turn" | "playbackRate">>;
}

/**
 * Slower for one line. It starts off with every question, so that each line is first heard at its real speed.
 * Give the status of the clip to `useSlowerEnd` too.
 */
export function useSlowReplay(): SlowReplay {
  const [isSlower, setIsSlower] = useState(false);
  const [turn, setTurn] = useState(0);
  return {
    isSlower,
    onSlowerChange(next) {
      setIsSlower(next);
      if (next) setTurn(turn + 1);
    },
    rest: () => setTurn(0),
    options: { autoPlay: turn > 0, turn, playbackRate: isSlower ? slowerRate : 1 },
  };
}

/** Turns Slower off when the slow clip ends or stops, so that it is lit only while the line sounds slowly. */
export function useSlowerEnd(
  { isSlower, onSlowerChange }: SlowReplay,
  status: ClipPlaybackStatus,
): void {
  const last = useRef(status);
  useEffect(() => {
    const wasPlaying = last.current === "playing";
    last.current = status;
    if (isSlower && wasPlaying && status !== "playing") onSlowerChange(false);
  });
}
