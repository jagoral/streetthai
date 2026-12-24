import { useEffect } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { createVoiceClock } from "../../ride/voice-clock.ts";

export interface ClipShareOptions {
  playback: ClipPlayback;
  motion: RideMotion;
  /**
   * Called on each frame with the share of the clip that sounded, from 0 to 1, and once with
   * `undefined` when it is over. `isStill` asks for less motion. Stable between renders.
   */
  draw: (share: number | undefined, isStill: boolean) => void;
}

/** Follows a clip at an even speed, whatever it says. */
export function useClipShare({
  playback: { status, clipTime },
  motion,
  draw,
}: ClipShareOptions): void {
  const playing = status === "playing";
  useEffect(() => {
    if (!playing) return;
    const clock = createVoiceClock(clipTime);
    const isStill = motion.reduced();
    let cancel: () => void = () => undefined;
    const next = (time: number) => {
      const clip = clock.at(time);
      if (clip !== undefined) draw(clip.position / clip.length, isStill);
      cancel = motion.nextFrame(next);
    };
    cancel = motion.nextFrame(next);
    return () => {
      cancel();
      draw(undefined, isStill);
    };
  }, [clipTime, draw, motion, playing]);
}
