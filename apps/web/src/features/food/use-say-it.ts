import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { clipsOf, type DishOrder } from "./use-dish-order.ts";
import { useSpokenLines, type SpokenLines } from "./use-spoken-lines.ts";

/** Listen to a sentence, say it without its words, and compare it with the voice. */
export type SayStep = "listen" | "try" | "compare";

export interface SayItOptions {
  readonly said: DishOrder;
  readonly audio: AudioPlayer;
  readonly playbackRate: number;
  readonly motion: RideMotion | undefined;
}

export interface SayIt {
  /** Which sentence of the order is open. The number of sentences stands for the whole order. */
  readonly at: number;
  readonly isWhole: boolean;
  readonly step: SayStep;
  /** Whether the Learner says it from memory now. The words come back with the voice. */
  readonly isHidden: boolean;
  readonly playback: SpokenLines;
  /** The sentence that sounds, or sounded last. */
  readonly line: number;
  readonly ride: BallRide;
  readonly open: (at: number) => void;
  /** Hides the words again. */
  readonly again: () => void;
  readonly goOn: () => void;
}

/**
 * Learning to say an order: each sentence alone, and then the whole order from its English. The voice speaks only on
 * Play, and only a voice that was heard to the end leads to the next step.
 */
export function useSayIt({ said: { lines }, audio, playbackRate, motion }: SayItOptions): SayIt {
  const [{ at, step }, setPlace] = useState<Place>(start);
  const isWhole = at === lines.length;
  const [last, setLast] = useState(0);
  const playback = useSpokenLines({
    audio,
    urls: clipsOf(isWhole ? lines : lines.slice(at, at + 1)),
    playbackRate,
    onHeard: () => setPlace((now) => ({ ...now, step: now.step === "listen" ? "try" : "compare" })),
  });
  if (playback.at !== undefined && playback.at !== last) setLast(playback.at);
  const line = isWhole ? last : at;
  const [first] = lines;
  const ride = useBallRide({
    playback,
    line: lines[line] ?? first ?? silence,
    motion,
    carry: audio,
  });
  const open = (next: number) => {
    playback.stop();
    ride.endNow();
    setLast(0);
    setPlace({ at: next, step: next === lines.length ? "try" : "listen" });
  };
  return {
    at,
    isWhole,
    step,
    isHidden: step === "try" && playback.status !== "playing",
    playback,
    line,
    ride,
    open,
    again: () => setPlace({ at, step: "try" }),
    goOn: () => open(at + 1),
  };
}

interface Place {
  readonly at: number;
  readonly step: SayStep;
}

const start: Place = { at: 0, step: "listen" };
const silence = { syllables: [] };
