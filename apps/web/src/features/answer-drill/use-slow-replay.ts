import { useState } from "react";
import { flushSync } from "react-dom";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";

export interface SlowReplay {
  readonly isSlower: boolean;
  /** The speed for `useClipPlayback`. */
  readonly playbackRate: number;
  /** Turning it on plays the answer slowly from its beginning, also while it already plays. */
  readonly turn: (isSlower: boolean, playback: Pick<ClipPlayback, "status" | "toggle">) => void;
}

/**
 * Slower for one answer. It starts off with every question, so that each answer is first heard at its real
 * speed. The new speed is rendered before the clip starts, and both happen inside the tap, because a phone
 * plays sound only then.
 */
export function useSlowReplay(): SlowReplay {
  const [isSlower, setIsSlower] = useState(false);
  return {
    isSlower,
    playbackRate: isSlower ? slowerRate : 1,
    turn(next, { status, toggle }) {
      flushSync(() => setIsSlower(next));
      if (!next) return;
      if (status === "playing") toggle();
      toggle();
    },
  };
}
