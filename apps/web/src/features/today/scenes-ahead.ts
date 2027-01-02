import type { LocalDay } from "../old-lines/met-days.ts";
import type { Talk } from "../talk-page/use-talk.ts";
import { cameraOf, type FirstScene, type KeptScene } from "./first-scene.ts";
import { heightOf } from "./today-heights.ts";
import { lookOf, type LookNow } from "./today-look.ts";
import { anotherTalk } from "./another-talk.ts";

/** What *Today* begins with from today on, if nobody talks: it changes with the next day, and again after a long time away. */
export function scenesAhead(talk: Talk, now: LookNow): readonly KeptScene[] {
  const scenes: KeptScene[] = [];
  let last = "";
  for (let days = 0; days <= daysLookedAhead; days += 1) {
    const day = dayAfter(talk.day, days);
    const today = talk.todayOn(day);
    const look = lookOf({ ...talk, today, day, hasSignal: true }, now);
    const scene = sceneOf(look);
    const text = JSON.stringify(scene);
    if (text !== last) scenes.push({ from: day, ...scene });
    last = text;
  }
  return scenes;
}

function sceneOf({ shown, picture, view, ground, trouble }: ReturnType<typeof lookOf>): FirstScene {
  const { between, lead, said, note, asksLength, gain, firstDone, large } = shown;
  const isWall = picture.gecko !== undefined;
  const things = picture.things ?? [];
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
