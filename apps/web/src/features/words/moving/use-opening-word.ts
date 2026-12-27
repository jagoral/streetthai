import { useCallback, useEffect, useState } from "react";
import type { ClipPlayback } from "../../../audio/use-clip-playback.ts";
import { browserMotion, type RideMotion } from "../../../ride/ride-motion.ts";

export interface OpeningWordOptions {
  readonly playback: Pick<ClipPlayback, "toggle" | "stop" | "prepare">;
  readonly isOpen: boolean;
  /** How long the clip is silent at its start, in seconds. */
  readonly silence: number;
  readonly motion?: RideMotion | undefined;
}

export interface OpeningWord {
  /** Whether the row opens and its clip has not started yet. */
  readonly isWaiting: boolean;
  /** Plays the word of a row that opens with this tap. */
  readonly open: () => void;
  /** Plays the word of an open row once more, or stops it. */
  readonly tap: () => void;
  /** Lets the word stay silent when its voice has not come yet, because something else plays. */
  readonly giveWay: () => void;
}

/**
 * Lets the voice of a word come once its row is open, so that the eye has found the picture before it moves.
 * The silence that a clip begins with counts, so many clips start with the tap. A row that closes stops its word.
 */
export function useOpeningWord({
  playback: { toggle, stop, prepare },
  isOpen,
  silence,
  motion = browserMotion,
}: OpeningWordOptions): OpeningWord {
  const [isStarting, setIsStarting] = useState(false);
  if (isStarting && !isOpen) setIsStarting(false);
  const wait = Math.max(0, voiceComesAfter - silence * 1000);

  useEffect(() => {
    if (!isStarting) return;
    let since: number | undefined;
    const look = (time: number) => {
      since ??= time;
      if (time - since < wait) cancel = motion.nextFrame(look);
      else {
        setIsStarting(false);
        toggle();
      }
    };
    let cancel = motion.nextFrame(look);
    return () => cancel();
  }, [isStarting, motion, toggle, wait]);

  useEffect(() => {
    if (isOpen) return stop;
  }, [isOpen, stop]);

  const open = useCallback(() => {
    if (wait === 0) toggle();
    else {
      prepare();
      setIsStarting(true);
    }
  }, [prepare, toggle, wait]);
  const giveWay = () => {
    if (!isStarting) return;
    setIsStarting(false);
    stop();
  };
  return { isWaiting: isStarting, open, tap: isStarting ? giveWay : toggle, giveWay };
}

/** The shortest time from the tap to the voice, in ms. The row takes `OPENING_MS` to open. */
const voiceComesAfter = 320;
