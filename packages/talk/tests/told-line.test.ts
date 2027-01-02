import { describe, expect, test } from "vitest";
import { linesIn, talkToday } from "../index.ts";
import { chooseLine, firstOf, says, thingsAfter, when, type LineChoice } from "../write.ts";
import {
  goodLearner,
  knows,
  libraryOf,
  memoryOf,
  of,
  recordBefore,
  shortStreet,
  tell,
  textOf,
  wholeEvening,
  worldOf,
  type Learner,
} from "./world.ts";

const toldHim = chooseLine(
  "told-him",
  "What may the whole street know?",
  { heat: "so-hot-today", learn: "learning-thai" },
  { before: { learn: ["He sees the Thai book in your bag."] } },
);

const withNext = (offers: LineChoice["offers"]) => [
  firstOf(
    [
      chooseLine("true", "True?", { hot: "so-hot-today", hungry: "core-hungry" }, { offers }),
      "The first way.",
    ],
    ["The next way."],
  ),
];

const choosing =
  (id: string): Learner =>
  (moment) =>
    moment.kind === "choice"
      ? moment.options.find((option) => option.id === id)?.press
      : goodLearner(moment);

describe("a line that the Learner chooses to say", () => {
  const script = [says.driver("hows-it-going"), toldHim];

  test("can have a sentence of its own right before it", () => {
    const learn = tell(script, {}, choosing("learn"));
    expect(textOf(learn)).toContain("He sees the Thai book in your bag.");
    expect(of(learn, "grow").map(({ clip, told }) => [clip.line, told.length])).toEqual([
      ["learning-thai", 1],
    ]);
    const heat = tell(script, {}, choosing("heat"));
    expect(textOf(heat)).not.toContain("He sees the Thai book in your bag.");
  });

  test("gives the lines that stand before it to the list to load", () => {
    const withVoice = { ...toldHim, before: { heat: [says.driver("what-happened")] } };
    const evenings = [wholeEvening(1, [withVoice])];
    const lines = linesIn({ ...shortStreet, evenings }).map(({ line }) => line);
    expect(lines).toContain("what-happened");
  });

  const withoutCore = { library: libraryOf((line) => !line.startsWith("core-")) };

  test("is one of those that can be played, or else the whole question goes", () => {
    expect(textOf(tell(withNext("all"), withoutCore))).toContain("The first way.");
    expect(textOf(tell(withNext("every"), withoutCore))[0]).toBe("The next way.");
    expect(textOf(tell(withNext("every")))).toContain("The first way.");
    const memory = memoryOf({ "so-hot-today": 2 });
    const offered = (offers: LineChoice["offers"]) =>
      of(tell(withNext(offers), { memory }), "choice").map(({ options }) => options.length);
    expect([offered("every"), offered("known")]).toEqual([[2], [1]]);
  });
});

describe("Today, after a line that the Learner chose", () => {
  const today = {
    place: "door",
    things: thingsAfter(toldHim, {
      heat: ["four-fans"],
      learn: ["four-books"],
      unknown: ["fan"],
    }),
    last: "At night four tables heard what you told him:",
    said: toldHim,
    question: "What do they do about it?",
  } as const;
  const evenings = [
    { ...wholeEvening(5, [when(toldHim, { heat: [], learn: [], unknown: [] })]), today },
  ];
  const world = worldOf({ evening: 5, scripts: { ...shortStreet, evenings }, memory: knows });
  const after = (id: string, line: string) =>
    talkToday(recordBefore(5, { answers: { "told-him": { id, line, times: 1 } } }), world);

  test("says the line, and shows what it has put there", () => {
    expect(after("learn", "learning-thai")).toMatchObject({
      things: ["four-books"],
      open: { last: "At night four tables heard what you told him:", said: "learning-thai" },
    });
    expect(after("heat", "so-hot-today").things).toEqual(["four-fans"]);
  });

  test("knows nothing of it on another phone", () => {
    const other = talkToday(recordBefore(5), world);
    expect(other.things).toEqual(["fan"]);
    expect(other.open).toMatchObject({ last: "At night four tables heard what you told him." });
    expect(other.open).not.toHaveProperty("said");
  });
});
