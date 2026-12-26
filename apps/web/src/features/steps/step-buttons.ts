import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { afterTime } from "../price-drill/after-time.ts";

/** What the buttons of the player are. Each has its place: Play or Stop in the middle, and Next beside it. */
export interface StepButtons {
  readonly main: "play" | "stop";
  /**
   * Whether the step was heard. Next is then dark, and what it brings plays by itself. Before that it goes on
   * in silence.
   */
  readonly isReady: boolean;
}

/** What a screen reader calls the two buttons. */
export interface ButtonNames {
  readonly main: string;
  readonly next: string;
}

/** How long Next takes no second tap, in ms. */
export const guardTime = 300;

/** Whether Next has just turned dark or light, so that a tap may still belong to what it did before. */
export function useNextGuard(isReady: boolean, motion: RideMotion): boolean {
  const last = useRef(isReady);
  const [isGuarded, setGuarded] = useState(false);
  useLayoutEffect(() => {
    if (last.current === isReady) return;
    last.current = isReady;
    setGuarded(true);
    return afterTime(motion, guardTime, () => setGuarded(false));
  }, [isReady, motion]);
  return isGuarded;
}

/** The last tap on a button, for a hurried finger that taps twice where one tap is enough. */
export interface LastTap {
  /** Whether it was so short ago that another tap belongs to it. */
  readonly isFresh: () => boolean;
  readonly keep: () => void;
}

export function useLastTap(motion: RideMotion): LastTap {
  const isFresh = useRef(false);
  const cancel = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancel.current?.(), []);
  return {
    isFresh: () => isFresh.current,
    keep() {
      cancel.current?.();
      isFresh.current = true;
      cancel.current = afterTime(motion, guardTime, () => {
        isFresh.current = false;
      });
    },
  };
}

/** The names of the buttons. `onward` is what Next says instead at the end of a page. */
export function namesOf({ main, isReady }: StepButtons, onward?: string): ButtonNames {
  return {
    main: main === "stop" ? "Stop" : "Play",
    next: onward ?? (isReady ? "Next" : "Next, without playing"),
  };
}

/** The button that a screen reader hears of once a step is quiet: Next after a sound, and Play before it. */
export function nextAct({ isReady }: StepButtons, names: ButtonNames): string {
  return isReady ? names.next : names.main;
}
