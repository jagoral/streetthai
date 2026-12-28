import { useEffect, useRef, useState } from "react";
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
  /** The sentence that sounds, or the one that Play starts with. */
  readonly line: number;
  readonly ride: BallRide;
  readonly open: (at: number) => void;
  /** Whether the voice was heard to the end, so that going on without the words is the next thing to do. */
  readonly isHeard: boolean;
  readonly hideWords: () => void;
  /** Goes back to listening, with the words. */
  readonly showWords: () => void;
  /** Whether the whole order is said from its English alone, the last thing to learn. Before that its strokes and meanings help. */
  readonly isEnglishOnly: boolean;
  readonly onlyEnglish: () => void;
  /** Whether the Learner said everything from memory and heard it again, so that they can order. */
  readonly isReady: boolean;
  readonly goOn: () => void;
}

/**
 * Learning to say an order: each sentence alone, and then the whole order from its English. The voice speaks only on
 * Play, and the words go only when the Learner hides them. When the order changes, the sentence that is open stays open.
 */
export function useSayIt({
  said: { lines, lineNames },
  audio,
  playbackRate,
  motion,
}: SayItOptions): SayIt {
  const [{ at, step, isHeard, isEnglishOnly }, setPlace] = useState<Place>(start);
  const isWhole = at === lines.length;
  const [last, setLast] = useState(0);
  const [names, setNames] = useState(lineNames);
  const isOtherOrder = names.join() !== lineNames.join();
  if (isOtherOrder) {
    setNames(lineNames);
    setLast(0);
    const name = names[at];
    const place = name === undefined ? wholeOf(lineNames) : lineNames.indexOf(name);
    setPlace(
      name === undefined || place === -1
        ? { ...start, at: Math.max(0, place) }
        : { at: place, step, isHeard, isEnglishOnly },
    );
  }
  const playback = useSpokenLines({
    audio,
    urls: clipsOf(isWhole ? lines : lines.slice(at, at + 1)),
    playbackRate,
    onHeard: () =>
      setPlace((now) => ({
        ...now,
        isHeard: true,
        step: now.step === "listen" ? "listen" : "compare",
      })),
  });
  if (playback.at !== undefined && playback.at !== last) setLast(playback.at);
  const { stop } = playback;
  const order = lineNames.join();
  const saidOrder = useRef(order);
  useEffect(() => {
    if (saidOrder.current !== order) stop();
    saidOrder.current = order;
  }, [order, stop]);
  const line = isWhole ? last : at;
  const [first] = lines;
  const ride = useBallRide({
    playback,
    line: lines[line] ?? first ?? silence,
    motion,
    carry: audio,
  });
  const isResting = last !== 0 && playback.status === "idle" && ride.phase === "home";
  useEffect(() => {
    if (isResting) setLast(0);
  }, [isResting]);
  const open = (next: number) => {
    playback.stop();
    ride.endNow();
    setLast(0);
    setPlace({
      at: next,
      step: "listen",
      isHeard: false,
      isEnglishOnly: false,
    });
  };
  return {
    at,
    isWhole,
    step,
    isEnglishOnly,
    isReady: step === "compare" && (isWhole ? isEnglishOnly : lines.length === 1),
    isHeard,
    isHidden: step === "try" && playback.status !== "playing",
    playback,
    line,
    ride,
    open,
    hideWords() {
      playback.stop();
      setPlace((now) => ({ ...now, step: "try" }));
    },
    showWords: () => setPlace((now) => ({ ...now, step: "listen", isHeard: true })),
    onlyEnglish: () => setPlace((now) => ({ ...now, step: "try", isEnglishOnly: true })),
    goOn: () => open(at + 1),
  };
}

interface Place {
  readonly at: number;
  readonly step: SayStep;
  /** Whether the voice was heard to the end on this page. */
  readonly isHeard: boolean;
  readonly isEnglishOnly: boolean;
}

const start: Place = { at: 0, step: "listen", isHeard: false, isEnglishOnly: false };
/** Where the whole order stands after its sentences. An order of one sentence is that sentence. */
function wholeOf(names: readonly string[]): number {
  return names.length === 1 ? 0 : names.length;
}

const silence = { syllables: [] };
