import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import type { LocalDay } from "../old-lines/met-days.ts";
import type { Talk } from "../talk-page/use-talk.ts";
import { cameraOf, type FirstScene, type KeptScene } from "./first-scene.ts";
import { heightOf } from "./today-heights.ts";
import { floorThings, lookOf, type LookNow } from "./today-look.ts";
import { anotherTalk } from "./another-talk.ts";

/**
 * What *Today* begins with from today on, if nobody talks: it changes with the next day, and again after a long time away.
 * `isOnPhone`: the next story can be told without a signal.
 */
export function scenesAhead(talk: Talk, now: LookNow, isOnPhone: boolean): readonly KeptScene[] {
  const scenes: KeptScene[] = [];
  let last = "";
  for (let days = 0; days <= daysLookedAhead; days += 1) {
    const day = dayAfter(talk.day, days);
    const then = { ...talk, today: talk.todayOn(day), day, canTellStory: () => false };
    const scene = sceneOf(lookOf({ ...then, hasSignal: true }, now));
    const noSignal = isOnPhone ? scene : sceneOf(lookOf({ ...then, hasSignal: false }, now));
    const isOther = JSON.stringify(noSignal) !== JSON.stringify(scene);
    const all = { ...scene, ...(isOther && { noSignal }) };
    const text = JSON.stringify(all);
    if (text !== last) scenes.push({ from: day, ...all });
    last = text;
  }
  return scenes;
}

function sceneOf({
  shown,
  picture,
  view,
  ground,
  trouble,
  floor,
}: ReturnType<typeof lookOf>): FirstScene {
  const { between, lead, said, note, asksLength, gain, firstDone, large } = shown;
  const isWall = picture.gecko !== undefined;
  const onFloor = floor && floorThings[floor][prefersReducedMotion() ? "still" : "first"];
  const things = [...(picture.things ?? []), ...(onFloor === undefined ? [] : [onFloor])];
  const waits = [
    (lead !== undefined || said !== undefined || gain !== undefined) && "lead",
    note !== undefined && "note",
    asksLength && "asks",
    between !== undefined && "under",
    large.words === anotherTalk && firstDone === undefined && "more",
  ];
  return {
    files: isWall
      ? [`gecko/${picture.gecko}`, ...things.map((thing) => `gecko+${thing}`)]
      : [picture.street, ...things.map((thing) => `${picture.street}+${thing}`)],
    ...(!isWall && picture.isEvening && { isEvening: true }),
    camera: cameraOf(isWall, view),
    ground,
    height: heightOf(shown, trouble !== undefined),
    waits: waits.filter(Boolean).join(" "),
    button: large.words,
  };
}

function dayAfter(day: LocalDay, days: number): LocalDay {
  return new Date(Date.parse(day) + days * dayLength).toISOString().slice(0, 10);
}

/** After three weeks the gecko asks where somebody was. */
const daysLookedAhead = 22;
const dayLength = 86_400_000;
