import { useEffect, useRef } from "react";
import type { TalkClock } from "../../daily-talk/talk-clock.ts";
import { playOnce } from "../parts-scene.ts";
import { createFloorScene, type FloorAct } from "./floor-acts.ts";

export interface OnTheFloorProps {
  act: FloorAct;
  clock: TalkClock;
}

/**
 * Lets what stands on the floor of the gecko's wall act once, after the gecko had his turn. Put it into the `inside` of
 * a movable `Place` whose picture has the thing. Without it, and with less motion, the picture stays as it is drawn.
 */
export function OnTheFloor({ act, clock }: OnTheFloorProps) {
  const self = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const wall = self.current?.parentElement?.querySelector('[data-slot="gecko"]');
    if (!wall || clock.reduced()) return;
    return playOnce({
      within: wall,
      thing: '[data-part="on-floor"]',
      scene: createFloorScene(act),
      wait: waits[act],
      clock,
    });
  }, [act, clock]);
  return <span ref={self} hidden data-slot="on-the-floor" />;
}

/** In ms after the picture is there, or after the gecko sleeps again. He only looks at his empty bag for so long. */
const waits: Readonly<Record<FloorAct, number>> = {
  "tortoise-sets-off": 2700,
  "tortoise-is-back": 100,
  "cat-on-router": 900,
};
