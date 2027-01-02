import type { CheckResult } from "@streetthai/progress";
import { describe, expect, test } from "vitest";
import { linesIn, type LineId, type Place, type SpeakMoment } from "../index.ts";
import {
  linesAbout,
  meanNearlyTheSame,
  onlyToGuests,
  onlyWhere,
  ruledOut,
  ruledOutByAnOrder,
} from "../second-lines.ts";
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
import { walkCourse } from "./learners.ts";
import { publishedLibrary, remembering, withCoreLines } from "./real-library.ts";

const atTheStall: WholeStory["whole"] = [
  at("stall"),
  says.cook("so-full#2"),
  answer("delicious"),
  says.cook("thank-you#1"),
];

const knowsBoth = memoryOf({ delicious: 2, "not-yet-hungry": 2 }, ["delicious"]);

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

const beside = (own: LineId, place: Place, knows: readonly LineId[]) => {
  const memory = memoryOf(Object.fromEntries([own, ...knows].map((line) => [line, 2])), [own]);
  const played = tell([at(place), says.cook("thank-you#1"), you(own)], { memory }, picks("own"));
  return linesOf(of(played, "speak").find(({ line }) => line === own))?.find(
    (line) => line !== own,
  );
};

const others = (played: Played) =>
  of(played, "speak").flatMap(({ toChoose = [] }) =>
    toChoose.map(({ clip }) => clip.line).filter((one) => one !== "delicious"),
  );

describe("two lines to choose from", () => {
  test("are the one that fits and one that the story rules out, and not always in the same order", () => {
    const orders = [0.2, 0.8].map((chance) =>
      firstTurn(tells(picks("own"), { chance }))?.toChoose?.map(({ clip }) => clip.line),
    );
    expect(orders).toEqual([
      ["not-yet-hungry", "delicious"],
      ["delicious", "not-yet-hungry"],
    ]);
  });

  test("are not there when the story rules out none of the lines that the Learner has met", () => {
    const memory = memoryOf({ delicious: 2, "from-uk": 2 }, ["delicious"]);
    expect(linesOf(firstTurn(tells(picks("own"), { memory })))).toBeUndefined();
  });

  test("can be one that the Learner has only heard, after those that they know", () => {
    const before = { met: ["stop-here"] };
    const heard = memoryOf({ delicious: 2 }, ["delicious"]);
    expect(linesOf(firstTurn(tells(picks("own"), { memory: heard, street: before })))).toEqual([
      "delicious",
      "stop-here",
    ]);
    expect(linesOf(firstTurn(tells(picks("own"), { street: before })))).toEqual([
      "delicious",
      "not-yet-hungry",
    ]);
  });

  test("have one beside an answer that the Learner picked a moment ago, which fits none of the answers", () => {
    const aboutToday = chooseLine("about-today", "What do you say?", {
      food: "delicious",
      heat: "so-full",
    });
    const played = tell(
      [at("stall"), aboutToday, says.cook("sorry-what"), answer(lineOf(aboutToday, "so-full"))],
      {
        memory: memoryOf(
          { delicious: 2, "not-yet-hungry": 2, "eaten-already": 2, "so-full": 2 },
          [],
        ),
      },
      picks("own"),
    );
    const turns = of(played, "speak");
    expect(turns.map(({ line }) => line)).toEqual(["delicious", "delicious"]);
    expect(linesOf(turns[1])).toEqual(["delicious", "not-yet-hungry"]);
  });

  describe("where the English says which one to take", () => {
    test("have one that people say there, about the same thing if there is one", () => {
      expect(beside("im-off-see-you", "desk", ["stop-here", "im-good"])).toBe("im-good");
      expect(beside("im-good", "desk", ["im-off-see-you", "im-sleepy"])).toBe("im-sleepy");
      expect(beside("im-off-see-you", "desk", ["stop-here"])).toBeUndefined();
      expect(beside("im-off-see-you", "motorbike", ["stop-here"])).toBe("stop-here");
    });

    test("never have two that mean nearly the same", () => {
      expect(beside("thank-you", "desk", ["thank-you-so-much"])).toBeUndefined();
      expect(beside("like-it-a-lot", "stall", ["delicious"])).toBeUndefined();
    });
  });

  test("have another second line than before in this visit and in the last one, as long as there is one", () => {
    const known = { delicious: 2, "not-yet-hungry": 2, "there-yet#1": 2, "core-hungry-already": 2 };
    const memory = memoryOf(known, ["delicious"]);
    const story = [...atTheStall, answer("delicious"), says.cook("thank-you#1")];
    const first = others(tell(story, { memory }, picks("own")));
    expect(new Set(first).size).toBe(2);
    const stoodBeside = Object.fromEntries(first.map((line) => [line, 0]));
    const next = others(tell(story, { memory, street: { stoodBeside, visits: 1 } }, picks("own")));
    expect(next).toHaveLength(2);
    expect(first).not.toContain(next[0]);
    expect(next[1]).not.toBe(next[0]);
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

describe("from the second Evening to the ninth", () => {
  const lengths = [1, 3, 6] as const;
  const voices = ["female", "male"] as const;
  const ways = [{ isSilent: true }, { silence: 1 }];
  const all = lengths.flatMap((minutes) =>
    voices.flatMap((voice) => ways.map((way) => ({ minutes, voice, ...way }))),
  );

  test.each(all)("nine in ten silent turns have two lines: %o", (way) => {
    const turns: (readonly LineId[] | undefined)[] = [];
    for (const seed of way.minutes === 1 ? [1, 2] : [1]) {
      walkCourse(
        {
          scripts: street,
          library: realLibrary,
          comesOn: () => true,
          days: 9,
          ...way,
          watch: (moment, _, evening) => {
            if (moment.kind !== "speak" || moment.helped !== "none" || evening === 1) return;
            turns.push(linesOf(moment));
          },
        },
        seed,
      );
    }
    expect(turns.length).toBeGreaterThan(12);
    expect(turns.filter((lines) => lines?.length === 2).length / turns.length).toBeGreaterThan(0.9);
  });
});

const realLibrary = remembering(withCoreLines(publishedLibrary()));

describe("what comes of the choice", () => {
  test("counts as what it is for whoever never speaks", () => {
    expect(resultOf(picks("own"), true)).toBe("passed");
    expect(resultOf(picks("own", 1), true)).toBe("unsure");
    expect(resultOf(picks("other"), true)).toBe("failed");
    expect(resultOf(picks("other", 1), true)).toBe("failed");
  });

  test("is the same for whoever only can't talk here", () => {
    expect(resultOf(picks("own"), false)).toBe("passed");
    expect(resultOf(picks("own", 1), false)).toBe("unsure");
    expect(resultOf(picks("other"), false)).toBe("failed");
  });

  test("is the fitting line in the voice of the Learner, and the story goes on with it", () => {
    for (const isSilent of [true, false]) {
      const [right, wrong] = [picks("own"), picks("other")].map((one) => tells(one, { isSilent }));
      expect(wrong && of(wrong, "line")[0]).toMatchObject({
        clip: { line: "delicious" },
        wentWell: false,
        turned: "said",
      });
      expect(wrong && textOf(wrong)).toEqual(right && textOf(right));
    }
  });
});

test("the lists name only lines that the Learner says somewhere, and no pair that means the same", () => {
  const all = new Set(linesIn(street).map(({ line }) => line));
  expect(
    Object.values(linesAbout).flatMap((lines) => lines.filter((line) => !all.has(line))),
  ).toEqual([]);
  const own = new Set(linesIn(street).flatMap(({ line, by }) => (by === "learner" ? [line] : [])));
  const named = [
    ...Object.entries(ruledOut).flatMap(([line, unfit]) => [line, ...unfit]),
    ...ruledOutByAnOrder,
    ...meanNearlyTheSame.flat(),
    ...Object.values(onlyWhere).flat(),
    ...onlyToGuests,
  ];
  expect([...new Set(named)].filter((line) => !own.has(line))).toEqual([]);
  const alike = Object.entries(ruledOut).filter(([line, unfit]) =>
    unfit.some((one) =>
      meanNearlyTheSame.some((same) => same.includes(line) && same.includes(one)),
    ),
  );
  expect(alike).toEqual([]);
});
