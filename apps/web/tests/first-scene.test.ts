import { expect, test } from "vitest";
import { placeKey } from "../src/features/conversation/conversation-store.ts";
import { talksDoneKey } from "../src/features/daily-talk/talks-done.ts";
import { learnerDay } from "../src/features/days/learner-day.ts";
import { firstVisitKey } from "../src/features/first-visit/first-visit-key.ts";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import {
  knownScenes,
  scenes,
  scenesKey,
  sceneToShow,
  type FirstScene,
  type KeptScene,
} from "../src/features/today/first-scene.ts";

const evening = new Date(2027, 0, 2, 19);
const today = learnerDay(evening);

type Kept = Readonly<Record<string, string>>;

const readIn = (kept: Kept) => (key: string) => kept[key] ?? null;

/** The function as the HTML has it: its text alone, far from the file that it is written in. */
function inPage(kept: Kept, now: Date, isOffline = false): FirstScene | undefined {
  const run = new Function(
    "read",
    "now",
    "known",
    "isOffline",
    `return (${sceneToShow})(read,now,known,isOffline)`,
  );
  return run(readIn(kept), now, JSON.parse(JSON.stringify(knownScenes)), isOffline);
}

const visitAt = (step: string, more = '"linesReady":["hello"]', day = today) => ({
  [firstVisitKey]: `{"step":"${step}",${more},"day":"${day}"}`,
});
const done = (...evenings: readonly number[]) => ({
  [talksDoneKey]: JSON.stringify(evenings.map((one) => `evening:${one}`)),
});
const people: readonly (readonly [who: string, kept: Kept, scene: FirstScene | undefined])[] = [
  ["somebody quite new", {}, undefined],
  ["somebody who only opened the old app", { [metDaysKey]: '{"lines":[]}' }, undefined],
  ["an old phrase", { [metDaysKey]: '{"lines":[["hello",{"days":1}]]}' }, scenes.oldApp],
  ["an old Topic", { [placesKey]: '{"opened":["hello"]}' }, scenes.oldApp],
  ["the old conversation", { [placeKey]: "learn ask-work" }, scenes.oldApp],
  ["a visit at the soups", visitAt("written"), scenes.soups],
  ["a visit at the desk", visitAt("falls-or-rises"), scenes.left],
  ["a visit at the desk without a line yet", visitAt("hello", '"linesReady":[]'), scenes.soups],
  ["a visit on the stairs", visitAt("stairs"), scenes.stairs],
  ["the first visit is over", { ...visitAt("done"), ...done(1) }, scenes.bananas],
  ["talks, and nothing kept", done(1, 2, 3), scenes.wall],
];

test.each(people)("before the first paint: %s", (_who, kept, scene) => {
  expect(sceneToShow(readIn(kept), evening, knownScenes, false)).toEqual(scene);
  expect(inPage(kept, evening)).toEqual(scene);
});

test("the scene of the day it is, which begins at 4 in the morning", () => {
  const kept = {
    ...done(1, 2),
    [scenesKey]: JSON.stringify([
      sceneFrom("2027-01-02", "today"),
      sceneFrom("2027-01-03", "tomorrow"),
      sceneFrom("2027-01-23", "after three weeks"),
    ]),
  };
  const shownAt = (now: Date) => inPage(kept, now)?.button;
  expect(shownAt(evening)).toBe("today");
  expect(shownAt(new Date(2027, 0, 3, 3, 59))).toBe("today");
  expect(shownAt(new Date(2027, 0, 3, 4))).toBe("tomorrow");
  expect(shownAt(new Date(2027, 1, 20, 12))).toBe("after three weeks");
});

test("without a signal it is the scene for a story that is not on the phone", () => {
  const noSignal = { ...scenes.wall, button: "no signal" };
  const kept = {
    ...done(1, 2),
    [scenesKey]: JSON.stringify([{ ...sceneFrom("2027-01-02", "today"), noSignal }]),
  };
  expect(inPage(kept, evening, true)?.button).toBe("no signal");
  expect(inPage(kept, evening)?.button).toBe("today");
});

function sceneFrom(from: string, button: string): KeptScene {
  return { from, ...scenes.wall, button };
}
