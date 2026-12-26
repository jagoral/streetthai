import type { Syllable, VendorLine } from "@streetthai/content";
import { expect, test } from "vitest";
import type { AnswerQuestion } from "../src/features/answer-drill/answer-questions.ts";
import type { Random } from "../src/lib/shuffled.ts";
import {
  answersToHear,
  countsOf,
  heardBefore,
  inVoice,
  keepAsked,
  keepRun,
  keptRun,
  missedAnswers,
  newHighPoliteReason,
  nextAnswer,
  openAnswer,
  pickMeaning,
  retryMissed,
  skipAnswer,
  startRun,
  stateOf,
  wasJustMissed,
  type AnswerRun,
} from "../src/features/answer-drill/answer-run.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";

test("the voices take turns, a woman first, and one voice can say all of them", () => {
  const run = startRun(questions);
  expect(run.questions.map(({ voice }) => voice)).toEqual(["female", "male", "female"]);
  expect(inVoice(run, "male").questions.map(({ voice }) => voice)).toEqual([
    "male",
    "male",
    "male",
  ]);
});

test("each reason for ká is told at its first answer only, and never in a man's voice", () => {
  const ends = (id: string, ...sounds: readonly string[]): AnswerQuestion => ({
    ...question(id, `right ${id}`),
    lines: { male: line, female: { ...line, particle: "ká", syllables: sounds.map(syllable) } },
  });
  const asked = [
    question("a", "right a"),
    ends("b", "nǎi", "ká"),
    ends("c", "nǎi", "ká"),
    ends("d", "ná", "ká"),
  ];
  const run = inVoice(startRun(asked), "female");
  const at = (index: number) => ({ ...run, round: { ...run.round, index } });
  expect([0, 1, 2, 3].map((index) => newHighPoliteReason(at(index)))).toEqual([
    undefined,
    "question",
    undefined,
    "after-na",
  ]);
  expect(newHighPoliteReason(inVoice(at(1), "male"))).toBeUndefined();
});

test("a pick stays, and Next opens the answer after it", () => {
  const picked = pickMeaning(pickMeaning(startRun(questions), "wrong"), "right a");
  expect(picked.round.pick).toBe("wrong");
  const next = nextAnswer(picked);
  expect([openAnswer(next)?.id, next.round.pick]).toEqual(["b", undefined]);
});

test("the end names the missed answers, and asks only them again, in another order and in the other voice", () => {
  const end = played(startRun(questions), ["right a", "wrong", "wrong"]);
  expect(openAnswer(end)).toBeUndefined();
  expect(missedAnswers(end).map(({ id }) => id)).toEqual(["b", "c"]);
  const again = retryMissed(end, reversing());
  expect(again.round.ids).toEqual(["c", "b"]);
  expect(again.questions.map(({ voice }) => voice)).toEqual(["female", "female", "male"]);
  expect(openAnswer(again)?.choices).toEqual(["right c", "wrong"]);
  const second = played(again, ["wrong", "right b"]);
  expect(missedAnswers(second).map(({ id }) => id)).toEqual(["c"]);
});

test("after another try the end lists the same answers, and says which were right only then", () => {
  const end = played(startRun(questions), ["right a", "wrong", "wrong"]);
  expect(countsOf(end)).toEqual({ total: 3, missed: 2, comeBack: 2 });
  const again = played(retryMissed(end, reversing()), ["wrong", "right b"]);
  expect(answersToHear(again).map(({ id }) => id)).toEqual(["c"]);
  expect(again.questions.map((one) => stateOf(again, one))).toEqual([
    "understood",
    "later",
    "missed",
  ]);
  const last = played(retryMissed(again, reversing()), ["right c"]);
  expect(countsOf(last)).toEqual({ total: 3, missed: 0, comeBack: 2 });
  expect(answersToHear(last).map(({ id }) => id)).toEqual(["b", "c"]);
});

test("an answer missed in the run before is held back for one run", () => {
  const memory = createStageMemory();
  const missed = [["b", "right b"]] as const;
  const heldBack = () => heardBefore(memory, missed).get("b")?.isHeld;
  expect(heldBack()).toBe(false);
  const end = played(startRun(questions), ["right a", "wrong", "right c"]);
  keepRun(memory, end);
  expect([
    wasJustMissed(memory, question("b", "right b")),
    wasJustMissed(memory, question("a", "right a")),
    heldBack(),
  ]).toEqual([true, false, true]);
  keepRun(memory, startRun(questions));
  expect(heldBack()).toBe(true);
  keepRun(memory, played(startRun(questions), ["right a", "right b", "right c"]));
  expect(heldBack()).toBe(false);
});

test("of two missed answers to a phrase the older one comes back first, unless it has to wait", () => {
  const memory = createStageMemory();
  const both = [
    ["b", "older"],
    ["b", "right b"],
  ] as const;
  expect(heardBefore(memory, both).get("b")).toMatchObject({ meaning: "older", isHeld: false });
  keepRun(memory, played(startRun(questions), ["right a", "wrong", "right c"]));
  expect(heardBefore(memory, both).get("b")).toMatchObject({ meaning: "older", isHeld: false });
  expect(heardBefore(memory, both.toReversed()).get("b")).toMatchObject({
    meaning: "older",
    isHeld: false,
  });
});

test("a skipped answer leaves the run, unless it was missed before", () => {
  const skipped = skipAnswer(startRun(questions));
  expect([skipped.questions.length, openAnswer(skipped)?.id]).toEqual([2, "b"]);
  const again = retryMissed(
    played(startRun(questions), ["wrong", "right b", "right c"]),
    reversing(),
  );
  expect(missedAnswers(skipAnswer(again)).map(({ id }) => id)).toEqual(["a"]);
});

test("an unfinished run is kept for the visit, a finished one is not", () => {
  const memory = createStageMemory();
  const run = startRun(questions);
  keepRun(memory, run);
  expect(keptRun(memory)).toBe(run);
  keepRun(memory, played(run, ["right a", "right b", "right c"]));
  expect(keptRun(memory)).toBeUndefined();
});

test("what was asked is remembered for the visit, the oldest first, with the missed ones of the device", () => {
  const memory = createStageMemory();
  for (const one of questions) keepAsked(memory, one);
  keepAsked(memory, question("a", "other a"));
  expect([...heardBefore(memory, [["c", "missed c"]])]).toEqual([
    ["b", { meaning: "right b", isMissed: false }],
    ["c", { meaning: "missed c", isMissed: true, isHeld: false }],
    ["a", { meaning: "other a", isMissed: false }],
  ]);
  expect([...heardBefore(createStageMemory(), [])]).toEqual([]);
});

const line: VendorLine = { thai: "", syllables: [] };
const questions = ["a", "b", "c"].map((id) => question(id, `right ${id}`));

function syllable(soundSpelling: string): Syllable {
  return { soundSpelling, tone: "high", joinsNext: false };
}

function question(id: string, meaning: string): AnswerQuestion {
  return {
    id,
    said: `Said ${id}`,
    meaning,
    own: { male: { ...line, particle: "kráp" }, female: { ...line, particle: "kâ" } },
    lines: { male: line, female: line },
    choices: ["wrong", meaning],
  };
}

function played(run: AnswerRun, picks: readonly string[]): AnswerRun {
  return picks.reduce((now, pick) => nextAnswer(pickMeaning(now, pick)), run);
}

/** Numbers that go down, so that whatever is shuffled with them stands in reverse. */
function reversing(): Random {
  let next = 1;
  return () => (next /= 2);
}
