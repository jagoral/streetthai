import { describe, expect, test } from "vitest";
import type { LineId, Minutes, TalkWorld } from "../index.ts";
import { returnsHere, returnsWith, you, type BigTalk, type Scripts } from "../write.ts";
import {
  dayAfter,
  memoryOf,
  of,
  recordBefore,
  shortEvening,
  shortStreet,
  shortWorld,
  textOfTold,
  visit,
  wholeEvening,
  type Played,
} from "./world.ts";

const old = [
  "hello",
  "not-spicy",
  "have-this-one",
  "its-raining",
  "stop-here",
  "no-bag",
  "check-bill",
  "live-here",
  "im-sleepy",
  "dont-know",
];
const missing = ["like-it-a-lot", "delicious", "want-to-pay", "too-spicy", "help-me"];

const memoryWith = (due: number) =>
  memoryOf(Object.fromEntries(old.map((line) => [line, 4])), old.slice(0, due));

const talkOf = (evening: number, lines: readonly LineId[]): BigTalk => ({
  id: `talk-of-${evening}`,
  title: "A talk",
  evening,
  place: "stall",
  turns: lines.map((line) => you(line)),
  done: "That talk is in My days.",
});

const scriptsWith = (...bigTalks: readonly BigTalk[]): Scripts => ({
  ...shortStreet,
  bigTalks,
  course: [],
  dayQuestions: [],
  smallTalks: [],
});

const needsNow = scriptsWith(talkOf(10, missing.slice(0, 3)));

const worldWith = (due: number, scripts = needsNow) =>
  shortWorld({ scripts, memory: memoryWith(due) });

const grown = (played: Played) => of(played, "grow").map(({ clip }) => clip.line);
const oldOnes = (played: Played) =>
  of(played, "line").filter(({ clip }) => old.includes(clip.line));
const newIn = (world: TalkWorld, minutes: Minutes = 3) => grown(visit({ world, minutes }));

const withWhole = (scripts: Scripts, ...own: readonly LineId[]): Scripts => {
  const whole = [...own.map((line) => you(line)), returnsHere, returnsHere];
  const evenings = scripts.evenings.map((one) =>
    one.evening === 5 ? wholeEvening(5, whole) : one,
  );
  return { ...scripts, evenings };
};
const oldBeside = (scripts: Scripts, ...own: readonly LineId[]) =>
  oldOnes(visit({ world: worldWith(9, withWhole(scripts, ...own)) })).length;
const newBeside = (...own: readonly LineId[]) => newIn(worldWith(3, withWhole(needsNow, ...own)));

describe("the next Big Talk", () => {
  test("gets one of its lines also while much is due, as soon as it would else come too late", () => {
    const inTime = scriptsWith(talkOf(10, missing.slice(0, 2)));
    expect(newIn(worldWith(9, inTime))).toEqual([]);
    expect(newIn(worldWith(9))).toEqual(["like-it-a-lot"]);
    expect(newIn(worldWith(9), 6)).toEqual(["like-it-a-lot"]);
  });

  test("counts the lines of every talk ahead, so a hard one begins before the one that is next", () => {
    const next = talkOf(10, missing.slice(0, 2));
    expect(newIn(worldWith(9, scriptsWith(next, talkOf(13, missing))))).toEqual(["like-it-a-lot"]);
    expect(newIn(worldWith(9, scriptsWith(next, talkOf(14, missing))))).toEqual([]);
  });

  test("takes the time of three old lines, and its line doesn't come twice in that visit", () => {
    const inTime = visit({ world: worldWith(9, scriptsWith()) });
    const needed = visit({ world: worldWith(9) });
    expect([inTime, needed].map((played) => oldOnes(played).length)).toEqual([8, 5]);
    const times = of(needed, "line").filter(({ clip }) => clip.line === "like-it-a-lot");
    expect(times).toHaveLength(1);
  });

  test("gets nothing in one minute, and nothing on the day after a week away", () => {
    expect(newIn(worldWith(9), 1)).toEqual([]);
    const world = worldWith(9);
    const record = recordBefore(5, { lastDay: dayAfter(-9), doneOn: dayAfter(-9) });
    expect(grown(visit({ world, record }))).toEqual([]);
  });

  test("leaves a line alone that an Evening before it teaches", () => {
    const evenings = needsNow.evenings.map((one) =>
      one.evening === 8 ? shortEvening(8, { answer: [you("delicious")] }) : one,
    );
    expect(newIn(worldWith(9, { ...needsNow, evenings }))).toEqual([]);
  });

  test("gets a line on an Evening with places for old ones, when that teaches at most one itself", () => {
    expect(newBeside()).toEqual(["like-it-a-lot"]);
    expect(newBeside("sorry")).toEqual(["sorry", "like-it-a-lot"]);
    expect(newBeside("sorry", "see-you-tomorrow")).toEqual(["sorry", "see-you-tomorrow"]);
  });

  test("takes three places where a line that the story teaches takes one", () => {
    expect(oldBeside(scriptsWith())).toBe(8);
    expect(oldBeside(scriptsWith(), "sorry")).toBe(7);
    expect(oldBeside(scriptsWith(), "sorry", "see-you-tomorrow")).toBe(6);
    expect(oldBeside(needsNow)).toBe(5);
    expect(oldBeside(needsNow, "sorry")).toBe(4);
  });

  test("gets its line with a reason, from whoever stands there", () => {
    const evenings = needsNow.evenings.map((one) =>
      one.evening === 5 ? wholeEvening(5, [returnsWith("cook")]) : one,
    );
    const played = visit({ world: worldWith(3, { ...needsNow, evenings }) });
    const [arrives] = of(played, "grow");
    expect(arrives?.told.map(textOfTold)).toEqual(["The cook: yes-i-have#1"]);
  });
});
