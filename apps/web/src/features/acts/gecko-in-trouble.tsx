import { useEffect, useEffectEvent, useRef } from "react";
import { eachFrame, type TalkClock } from "../daily-talk/talk-clock.ts";
import { bodyIn, pointOfTail } from "./gecko-body.ts";
import { home } from "./gecko-on-wall.ts";
import { mix } from "./gecko-shapes.ts";
import { lengthOf, troubleAt, type Trouble, type TroubleNow } from "./gecko-trouble.ts";
import { GeckoWalk, type GeckoPose } from "./gecko-walk.ts";

export interface GeckoInTroubleProps {
  trouble: Trouble;
  clock: TalkClock;
  /** He wakes up or falls asleep, which another drawing of him shows. */
  onMood: (mood: TroubleNow["mood"]) => void;
  /** He has had his turn, and nothing of him moves any more. */
  onOver?: () => void;
}

/**
 * Plays his trouble once, a moment after the page opens. Put it into the `inside` of a movable `Place` whose picture has
 * the thing on his tail. Without it, and with less motion, the picture stands there and says the same.
 */
export function GeckoInTrouble({ trouble, clock, onMood, onOver }: GeckoInTroubleProps) {
  const self = useRef<HTMLSpanElement>(null);
  const tellMood = useEffectEvent(onMood);
  const tellOver = useEffectEvent(() => onOver?.());
  useEffect(() => {
    const wall = self.current?.parentElement?.querySelector('[data-slot="gecko"]');
    if (!wall || clock.reduced()) return;
    let time = -pauseBefore[trouble];
    let last = clock.now();
    let mood = troubleAt(trouble, 0).mood;
    const stop = eachFrame(clock, () => {
      const now = clock.now();
      const passed = Math.min(longestFrame, now - last);
      last = now;
      if (moodIn(wall) !== mood) return;
      time += passed;
      const moment = troubleAt(trouble, Math.max(0, time));
      if (moment.mood !== mood) {
        ({ mood } = moment);
        tellMood(mood);
        return;
      }
      if (time > 0) draw(wall, trouble, moment);
      if (time <= lengthOf[trouble]) return;
      stop();
      tellOver();
    });
    return stop;
  }, [clock, trouble]);
  return <span ref={self} hidden data-slot="gecko-in-trouble" />;
}

const pauseBefore: Readonly<Record<Trouble, number>> = { "empty-bag": 500, "moth-in-bag": 900 };
const longestFrame = 50;

/** Where the bag hangs on the tail. */
const hangsAt = 0.737;

const atHome = new GeckoWalk(home).pose;

/** Only his open eyes have a pupil. Nothing is known before his parts are in the page. */
function moodIn(wall: Element): TroubleNow["mood"] | undefined {
  const head = wall.querySelector('[data-part="gecko"] [data-part="head"]');
  const hasBag = wall.querySelector('[data-part="hung-bag"]') !== null;
  if (head === null || !hasBag) return undefined;
  return head.querySelector('[data-part="eyes"] > g') === null ? "asleep" : "asks";
}

function draw(wall: Element, trouble: Trouble, now: TroubleNow): void {
  const { sway, nod, look, lid, handUp, mood } = now;
  const pose: GeckoPose = {
    ...atHome,
    sway,
    nod,
    look,
    lid,
    feet: {
      ...atHome.feet,
      armNear: {
        at: [
          mix(handAsleep[0], atHome.feet.armNear.at[0], handUp),
          mix(handAsleep[1], atHome.feet.armNear.at[1], handUp),
        ],
        lift: handUp > 0 && handUp < 1 ? Math.sin(Math.PI * handUp) * 0.6 : 0,
      },
    },
  };
  if (mood === "asks") bodyIn(wall)?.draw(pose);
  const bag = wall.querySelector('[data-part="hung-bag"]');
  const [x, middle] = pointOfTail(pose, hangsAt);
  const y = middle - 1.7;
  const [drawnX, drawnY] = drawnAt[trouble];
  const [dx, dy] = mood === "asks" ? [x - drawnX, y - drawnY] : [0, 0];
  bag?.setAttribute("transform", `translate(${fine(dx)} ${fine(dy)}) rotate(${fine(now.bag)})`);
  bag
    ?.querySelector('[data-part="moth"]')
    ?.setAttribute("transform", `translate(0 ${fine(-19 * now.moth)}) scale(${fine(now.wings)} 1)`);
}

const handAsleep = [31, 48] as const;

/** Where `trouble.js` has drawn the bag on the wall. */
const drawnAt: Readonly<Record<Trouble, readonly [x: number, y: number]>> = {
  "empty-bag": [55, 154.6],
  "moth-in-bag": [54, 152],
};

function fine(value: number): number {
  return Number(value.toFixed(2));
}
