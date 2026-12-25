import { useLayoutEffect, useRef, useState } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { afterTime } from "../price-drill/after-time.ts";

/** What the buttons of the player are. `next` on the side is the white arrow, which plays nothing. */
export interface StepButtons {
  readonly main: "play" | "stop" | "next";
  readonly side: "next" | "play" | "stop";
}

/** What a screen reader calls the two buttons. */
export interface ButtonNames {
  readonly main: string;
  readonly side: string;
}

/** How long Next and Stop take no tap after they changed into each other, in ms. */
export const guardTime = 300;

/** Whether the large button has just changed between Next and Stop and takes no tap yet. */
export function useButtonGuard(main: StepButtons["main"], motion: RideMotion): boolean {
  const last = useRef(main);
  const [isGuarded, setGuarded] = useState(false);
  useLayoutEffect(() => {
    const before = last.current;
    last.current = main;
    if (before === main) return;
    if (before === "play" || main === "play") {
      setGuarded(false);
      return;
    }
    setGuarded(true);
    return afterTime(motion, guardTime, () => setGuarded(false));
  }, [main, motion]);
  return isGuarded;
}
