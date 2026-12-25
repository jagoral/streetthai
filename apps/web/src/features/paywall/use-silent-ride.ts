import type { SpokenLine } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ClipReading } from "../../audio/audio-player.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";

/**
 * Plays a line once without sound, at the speed of its clip, so that a ball can ride it. With reduced
 * motion it is over at once.
 */
export function useSilentRide(line: SpokenLine, motion: RideMotion): ClipPlayback {
  const [playing, setPlaying] = useState(() => !motion.reduced());
  const reading = useRef<ClipReading | undefined>(undefined);
  const length = line.clip?.timing?.length ?? line.syllables.length * secondsPerSyllable;

  useEffect(() => {
    if (!playing) return;
    let cancel: (() => void) | undefined;
    let start: number | undefined;
    const step = (time: number) => {
      start ??= time + openingTime;
      const position = (time - start) / 1000;
      if (position >= length) {
        reading.current = undefined;
        setPlaying(false);
        return;
      }
      reading.current = position > 0 ? { position, length, speed: 1 } : undefined;
      cancel = motion.nextFrame(step);
    };
    cancel = motion.nextFrame(step);
    return () => cancel?.();
  }, [length, motion, playing]);

  const clipTime = useCallback(() => reading.current, []);
  return {
    status: playing ? "playing" : "idle",
    toggle: nothing,
    stop: nothing,
    prepare: nothing,
    clipTime,
  };
}

/** The line draws itself before the ball sets off, in ms. */
const openingTime = 350;
const secondsPerSyllable = 0.35;

function nothing(): void {}
