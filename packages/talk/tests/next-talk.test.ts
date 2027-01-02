import { describe, expect, test } from "vitest";
import type { LineId, Minutes, TalkWorld } from "../index.ts";
import {
  bigTalkHere,
  dayQuestion,
  go,
  returnsHere,
  returnsWith,
  says,
  you,
  type BigTalk,
  type EveningScript,
  type Scripts,
  type Turns,
} from "../write.ts";
import {
  allLines,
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
  soon: "you can have this talk",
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

const needsNow = scriptsWith(talkOf(10, missing.slice(0, 4)));

const worldWith = (due: number, scripts = needsNow) =>
  shortWorld({ scripts, memory: memoryWith(due) });

const grown = (played: Played) => of(played, "grow").map(({ clip }) => clip.line);
const oldOnes = (played: Played) =>
  of(played, "line").filter(({ clip }) => old.includes(clip.line));
const newIn = (world: TalkWorld, minutes: Minutes = 3) => grown(visit({ world, minutes }));

const withEvening = (scripts: Scripts, other: EveningScript): Scripts => ({
  ...scripts,
  evenings: scripts.evenings.map((one) => (one.evening === other.evening ? other : one)),
});
const withWhole = (scripts: Scripts, ...own: readonly LineId[]): Scripts =>
  withEvening(
    scripts,
    wholeEvening(5, [...own.map((line) => you(line)), returnsHere, returnsHere]),
  );
const oldBeside = (due: number, scripts: Scripts, ...own: readonly LineId[]) =>
  oldOnes(visit({ world: worldWith(due, withWhole(scripts, ...own)) })).length;
const newBeside = (...own: readonly LineId[]) => newIn(worldWith(3, withWhole(needsNow, ...own)));

const withAsked = (scripts: Scripts) =>
  visit({ world: worldWith(9, scripts), learnNow: ["gecko-in-my-room"] });
const teachesIt = (evening: number) =>
  withEvening(needsNow, shortEvening(evening, { answer: [you("delicious")] }));
const reasonAfter = (...story: Turns) => {
  const scripts = withEvening(needsNow, wholeEvening(5, [...story, returnsWith("cook")]));
  const memory = memoryOf({ hello: 4, "yes-i-like-it": 4 }, ["yes-i-like-it"]);
  const played = visit({ world: shortWorld({ scripts, memory }) });
  const [arrives] = of(played, "grow");
  return {
    arrives: arrives?.told.map(textOfTold),
    old: of(played, "speak").map(({ line }) => line),
  };
};

describe("the next Big Talk", () => {
  test("gets one of its lines also while much is due, as soon as it would else come too late", () => {
    const inTime = scriptsWith(talkOf(10, missing.slice(0, 3)));
    expect(newIn(worldWith(9, inTime))).toEqual([]);
    expect(newIn(worldWith(9))).toEqual(["like-it-a-lot"]);
    expect(newIn(worldWith(9), 6)).toEqual(["like-it-a-lot"]);
  });

  test("counts the lines of every talk ahead, so a hard one begins before the one that is next", () => {
    const next = talkOf(10, missing.slice(0, 2));
    expect(newIn(worldWith(9, scriptsWith(next, talkOf(12, missing))))).toEqual(["like-it-a-lot"]);
    expect(newIn(worldWith(9, scriptsWith(next, talkOf(13, missing))))).toEqual([]);
  });

  test("takes the time of four old lines or of two, and its line doesn't come twice in that visit", () => {
    const oldIn = (minutes: Minutes) =>
      [scriptsWith(), needsNow].map(
        (scripts) => oldOnes(visit({ world: worldWith(9, scripts), minutes })).length,
      );
    expect([oldIn(3), oldIn(6)]).toEqual([
      [8, 4],
      [8, 6],
    ]);
    const needed = visit({ world: worldWith(9) });
    const times = of(needed, "line").filter(({ clip }) => clip.line === "like-it-a-lot");
    expect(times).toHaveLength(1);
  });

  test("gets nothing in one minute, and nothing on the day after a week away", () => {
    expect(newIn(worldWith(9), 1)).toEqual([]);
    expect(newIn(worldWith(0, withWhole(needsNow)), 1)).toEqual([]);
    const world = worldWith(9);
    const record = recordBefore(5, { lastDay: dayAfter(-9), doneOn: dayAfter(-9) });
    expect(grown(visit({ world, record }))).toEqual([]);
  });

  test("leaves a line alone that an Evening before it teaches", () => {
    expect(newIn(worldWith(9, teachesIt(8)))).toEqual([]);
    expect(newIn(worldWith(9, teachesIt(12)))).toEqual(["like-it-a-lot"]);
  });

  test("gets the next line on an Evening that teaches one of them", () => {
    const five = scriptsWith(talkOf(10, missing));
    const beside = newIn(worldWith(3, withWhole(five, "like-it-a-lot")));
    expect(beside).toEqual(["like-it-a-lot", "delicious"]);
  });

  test("gets one early when it has very many, and always after a line that the Learner asked for", () => {
    const many = allLines.filter((line) => !old.includes(line)).slice(0, 11);
    expect(newIn(worldWith(3, scriptsWith(talkOf(20, many))))).toEqual(many.slice(0, 1));
    expect(newIn(worldWith(3, scriptsWith(talkOf(21, many))))).toEqual([]);
    const played = visit({ world: worldWith(9), learnNow: ["gecko-in-my-room"] });
    expect(grown(played)).toEqual(["gecko-in-my-room"]);
  });

  test("lets no answer about the day be new while it needs its lines, also when no story is left", () => {
    const asked = dayQuestion("bag", {
      about: "day",
      asks: [says.cook("hello#1")],
      answers: { no: { say: "sorry", after: [] }, yes: { say: "see-you-tomorrow", after: [] } },
      after: [],
    });
    const on = (talk: number) => {
      const scripts = scriptsWith(talkOf(talk, missing.slice(0, 3)));
      const world = shortWorld({
        evening: 22,
        scripts: { ...scripts, dayQuestions: [asked], course: ["sorry"] },
        memory: memoryWith(0),
      });
      return newIn(world);
    };
    expect(on(26)).toEqual(["like-it-a-lot"]);
    expect(on(28)).toEqual(["sorry"]);
  });

  test("gets none on the Evening of another Big Talk, which leaves one place for an old line", () => {
    const tonight = talkOf(5, ["im-sleepy"]);
    const scripts = scriptsWith(tonight, talkOf(10, missing.slice(0, 4)));
    const played = (...own: readonly LineId[]) => {
      const whole = [...own.map((line) => you(line)), bigTalkHere([]), returnsHere, returnsHere];
      return visit({ world: worldWith(5, withEvening(scripts, wholeEvening(5, whole))) });
    };
    expect(grown(played())).toEqual([]);
    expect(oldOnes(played()).map(({ clip }) => clip.line)).toEqual(["im-sleepy", "hello"]);
    const three = old.slice(0, 3);
    expect(oldOnes(played(...three)).map(({ clip }) => clip.line)).toEqual([...three, "im-sleepy"]);
  });

  test("gets a line on an Evening with places for old ones, when that teaches at most one itself", () => {
    expect(newBeside()).toEqual(["like-it-a-lot"]);
    expect(newBeside("sorry")).toEqual(["sorry", "like-it-a-lot"]);
    expect(newBeside("sorry", "see-you-tomorrow")).toEqual(["sorry", "see-you-tomorrow"]);
  });

  test("takes four places where a line that the story teaches takes one", () => {
    expect(oldBeside(9, scriptsWith())).toBe(8);
    expect(oldBeside(9, scriptsWith(), "sorry")).toBe(7);
    expect(oldBeside(9, scriptsWith(), "sorry", "see-you-tomorrow")).toBe(6);
    expect(oldBeside(9, needsNow)).toBe(4);
    expect(oldBeside(9, needsNow, "sorry")).toBe(3);
  });

  test("takes as many places as a line that the Learner asked for", () => {
    const framed = withAsked(scriptsWith());
    const whole = withAsked(withWhole(scriptsWith()));
    expect([framed, whole].map((played) => oldOnes(played).length)).toEqual([4, 4]);
    expect([framed, whole].map(grown)).toEqual([["gecko-in-my-room"], ["gecko-in-my-room"]]);
  });

  test("takes one place while little is due", () => {
    expect(oldBeside(5, scriptsWith())).toBe(3);
    expect(oldBeside(5, needsNow)).toBe(2);
  });

  test("gets its line with a reason, from whoever stands there", () => {
    expect(reasonAfter()).toEqual({
      arrives: ["Your box from the stall is empty.", "The cook: yes-i-have#1"],
      old: [],
    });
    const askedAlready = reasonAfter(says.cook("yes-i-have#1"), go("Go on"));
    expect(askedAlready.arrives).not.toContain("The cook: yes-i-have#1");
  });
});
