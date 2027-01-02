import { useEffect, useRef, useState } from "react";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { GeckoOnWall, type GeckoTurn } from "./gecko-on-wall.ts";

export interface WalkingGeckoProps {
  /** The page that stands under his picture. */
  at: number;
  turn: GeckoTurn;
  clock: TalkClock;
  isVoiceHeard: boolean;
}

/**
 * Lets the gecko walk in the drawing that a movable `Place` has of his wall. Put it into its `inside`. Without it he
 * stands there as he is drawn.
 */
export function WalkingGecko({ at, turn, clock, isVoiceHeard }: WalkingGeckoProps) {
  const self = useRef<HTMLSpanElement>(null);
  const [gecko] = useState(() => new GeckoOnWall(clock));
  useEffect(() => gecko.hear(isVoiceHeard), [gecko, isVoiceHeard]);
  useEffect(() => gecko.turn(turn), [gecko, at, turn]);
  useEffect(() => {
    const { current } = self;
    const frame = current?.closest('[data-slot="place"]');
    const wall = current?.parentElement?.querySelector('[data-slot="gecko"]');
    if (!current || !frame || !wall) return undefined;
    return gecko.enter(wall, frame, (state) => current.setAttribute("data-gecko", state));
  }, [gecko]);
  return <span ref={self} hidden data-slot="walking-gecko" />;
}
