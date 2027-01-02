import type { CheckResult } from "@streetthai/progress";
import { describe, expect, test } from "vitest";
import { linesIn, type LineId, type SpeakMoment } from "../index.ts";
import { fitNearlyAnywhere, linesAbout } from "../line-topics.ts";
import { street } from "../street.ts";
import { answer, at, chooseLine, lineOf, mistaken, says, you, type WholeStory } from "../write.ts";
import {
  goodLearner,
  memoryOf,
  of,
  tell,
  textOf,
  type Learner,
  type Played,
  type Telling,
} from "./world.ts";

const atTheStall: WholeStory["whole"] = [
  at("stall"),
  says.cook("so-full#2"),
  answer("delicious"),
  says.cook("thank-you#1"),
];

const knowsBoth = memoryOf({ delicious: 2, "stop-here": 2 }, ["delicious"]);

const picks =
  (which: "own" | "other", helps = 0): Learner =>
  (moment) => {
    if (moment.kind !== "speak") return goodLearner(moment);
    const order = ["none", "meaning", "whole"];
    if (moment.help !== undefined && order.indexOf(moment.helped) < helps) return moment.help;
    const isOwn = ({ clip }: NonNullable<SpeakMoment["toChoose"]>[number]) =>
      clip.line === moment.line;
    return (
      moment.toChoose?.find((one) => isOwn(one) === (which === "own"))?.press ?? moment.cannotTalk
    );
  };

const tells = (learner: Learner, options: Telling = {}) =>
  tell(atTheStall, { memory: knowsBoth, ...options }, learner);

const firstTurn = (played: Played) => of(played, "speak").find(({ line }) => line === "delicious");

const linesOf = (moment: SpeakMoment | undefined) =>
  moment?.toChoose?.map(({ clip }) => clip.line).toSorted();

const resultOf = (learner: Learner, isSilent: boolean): CheckResult | undefined => {
  const facts = tells(learner, { isSilent }).record.owed;
  return facts.flatMap((one) =>
    one.kind === "line" && one.line === "delicious" ? [one.result] : [],
  )[0];
};

describe("two lines to choose from", () => {
  test("are the one that fits and one that the Learner knows, and not always in the same order", () => {
    const orders = [0.2, 0.8].map((chance) =>
      firstTurn(tells(picks("own"), { chance }))?.toChoose?.map(({ clip }) => clip.line),
    );
    expect(orders).toEqual([
      ["stop-here", "delicious"],
      ["delicious", "stop-here"],
    ]);
  });

  test("are not there when the Learner knows no line that surely doesn't fit", () => {
    const onlyAboutFood = memoryOf({ delicious: 2, "not-spicy": 2, "thank-you": 2 }, ["delicious"]);
    expect(linesOf(firstTurn(tells(picks("own"), { memory: onlyAboutFood })))).toBeUndefined();
  });

  test("have no small talk beside a question that nobody waited for, because it would fit, too", () => {
    const atTheLight = [at("traffic"), answer("eaten-yet"), says.driver("sorry")];
    const secondLine = (knows: LineId) => {
      const memory = memoryOf({ "eaten-yet": 2, [knows]: 2 }, ["eaten-yet"]);
      const played = tell(atTheLight, { memory }, picks("own"));
      return linesOf(of(played, "speak").find(({ line }) => line === "eaten-yet"));
    };
    expect(secondLine("what-do-you-like-doing")).toBeUndefined();
    expect(secondLine("how-much")).toEqual(["eaten-yet", "how-much"]);
  });

  test("never have a line that names nothing and so could answer, too", () => {
    const memory = memoryOf({ "to-this-place": 2, "live-here": 2 }, ["to-this-place"]);
    const played = tell(
      [at("motorbike"), says.driver("to-this-place#1"), answer("to-this-place")],
      { memory },
      picks("own"),
    );
    expect(linesOf(of(played, "speak")[0])).toBeUndefined();
  });

  test("are not there for an answer that the Learner picked a moment ago", () => {
    const aboutToday = chooseLine("about-today", "What do you say?", {
      food: "delicious",
      heat: "so-hot-today",
    });
    const played = tell(
      [
        at("stall"),
        aboutToday,
        says.cook("sorry-what"),
        answer(lineOf(aboutToday, "so-hot-today")),
      ],
      { memory: memoryOf({ delicious: 2, "so-hot-today": 2, "stop-here": 2 }, []) },
      picks("own"),
    );
    const turns = of(played, "speak");
    expect(turns.map(({ line }) => line)).toEqual(["delicious", "delicious"]);
    expect(linesOf(turns[1])).toBeUndefined();
  });

  test("have a line that means something else where the English says which one to take", () => {
    const withEnglish = tell(
      [at("stall"), says.cook("so-full#2"), you("delicious")],
      { memory: memoryOf({ delicious: 2, "thank-you": 2 }, ["delicious"]) },
      picks("own"),
    );
    expect(linesOf(firstTurn(withEnglish))).toEqual(["delicious", "thank-you"]);
  });

  test("are the line and the one that somebody mixed up with it", () => {
    const nearly = mistaken(says.cook("want-to-try-some#2"), {
      believes: "You are full.",
      situation: [],
      answer: you("no-thank-you"),
      near: {
        right: "no-thank-you",
        whenRight: [],
        spoke: { tells: "Oh.", go: "Go on" },
      },
      nodded: [],
      instead: [],
    });
    const memory = memoryOf({ "no-thank-you": 2, "stop-here": 2 }, ["no-thank-you"]);
    const played = tell([at("stall"), nearly], { memory }, picks("own"));
    const turn = of(played, "speak").find(({ line }) => line === "no-thank-you");
    expect(linesOf(turn)).toEqual(["no-thank-you", "want-to-try-some#2"]);
  });

  test("go once the whole line stands there", () => {
    const turns = of(tells(picks("own", 2)), "speak").filter(({ line }) => line === "delicious");
    expect(turns.map(({ helped, toChoose }) => [helped, toChoose?.length])).toEqual([
      ["none", 2],
      ["meaning", 2],
      ["whole", undefined],
    ]);
  });
});

describe("what comes of the choice", () => {
  test("counts as what it is for whoever never speaks", () => {
    expect(resultOf(picks("own"), true)).toBe("passed");
    expect(resultOf(picks("own", 1), true)).toBe("unsure");
    expect(resultOf(picks("other"), true)).toBe("failed");
    expect(resultOf(picks("other", 1), true)).toBe("failed");
  });

  test("leaves the right line unsaid for whoever only can't talk here", () => {
    expect(resultOf(picks("own"), false)).toBe("unsaid");
    expect(resultOf(picks("other"), false)).toBe("failed");
  });

  test("is the fitting line in the voice of the Learner, and the story goes on with it", () => {
    for (const isSilent of [true, false]) {
      const [right, wrong] = [picks("own"), picks("other")].map((one) => tells(one, { isSilent }));
      expect(wrong && of(wrong, "line")[0]).toMatchObject({
        clip: { line: "delicious" },
        wentWell: false,
      });
      expect(wrong && textOf(wrong)).toEqual(right && textOf(right));
    }
  });
});

test("every line of the Learner has its topics, or fits nearly anywhere", () => {
  const sorted = new Set<LineId>([...Object.values(linesAbout).flat(), ...fitNearlyAnywhere]);
  const own = linesIn(street).flatMap(({ line, by }) => (by === "learner" ? [line] : []));
  expect(
    [...new Set(own)].filter((line) => !sorted.has(line) && !line.startsWith("order-")),
  ).toEqual([]);
});
