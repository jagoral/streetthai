import { useState } from "react";
import type { ClipPlaybackOptions } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";

export interface SlowReplay {
  readonly isSlower: boolean;
  /** Turning it on plays the answer slowly from its beginning, also while it already plays. */
  readonly onSlowerChange: (isSlower: boolean) => void;
  /** Lets the next clip wait for Play, as after a change of the voice. */
  readonly rest: () => void;
  /** What `useClipPlayback` needs for it. */
  readonly options: Required<Pick<ClipPlaybackOptions, "autoPlay" | "turn" | "playbackRate">>;
}

/**
 * Slower for one answer. It starts off with every question, so that each answer is first heard at its real
 * speed.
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
