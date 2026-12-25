import type { VendorLine } from "@streetthai/content";
import { expect, test } from "vitest";
import type { AnswerQuestion, Random } from "../src/features/answer-drill/answer-questions.ts";
import {
  heardBefore,
  inVoice,
  keepAsked,
  keepRun,
  keptRun,
  missedAnswers,
  nextAnswer,
  openAnswer,
  pickMeaning,
  retryMissed,
  skipAnswer,
  startRun,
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

test("a pick stays, and Next opens the answer after it", () => {
  const picked = pickMeaning(pickMeaning(startRun(questions), "wrong"), "right a");
  expect(picked.round.pick).toBe("wrong");
  const next = nextAnswer(picked);
  expect([openAnswer(next)?.id, next.round.pick]).toEqual(["b", undefined]);
});

test("the end names the missed answers, and asks only them again, in the other voice", () => {
  const end = played(startRun(questions), ["right a", "wrong", "wrong"]);
  expect(openAnswer(end)).toBeUndefined();
  expect(missedAnswers(end).map((missed) => [missed.index, missed.question.id])).toEqual([
    [1, "b"],
    [2, "c"],
  ]);
  const again = retryMissed(end, reversing());
  expect(again.round.ids).toEqual(["b", "c"]);
  expect(again.questions.map(({ voice }) => voice)).toEqual(["female", "female", "male"]);
  expect(openAnswer(again)?.choices).toEqual(["right b", "wrong"]);
  const second = played(again, ["right b", "wrong"]);
  expect(missedAnswers(second).map((missed) => missed.question.id)).toEqual(["c"]);
});

test("a skipped answer leaves the run, unless it was missed before", () => {
  const skipped = skipAnswer(startRun(questions));
  expect([skipped.questions.length, openAnswer(skipped)?.id]).toEqual([2, "b"]);
  const again = retryMissed(
    played(startRun(questions), ["wrong", "right b", "right c"]),
    reversing(),
  );
  expect(missedAnswers(skipAnswer(again)).map((missed) => missed.question.id)).toEqual(["a"]);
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
  expect([...heardBefore(memory, new Map([["c", "missed c"]]))]).toEqual([
    ["b", { meaning: "right b", isMissed: false }],
    ["c", { meaning: "missed c", isMissed: true }],
    ["a", { meaning: "other a", isMissed: false }],
  ]);
  expect([...heardBefore(createStageMemory(), new Map())]).toEqual([]);
});

const line: VendorLine = { thai: "", syllables: [] };
const questions = ["a", "b", "c"].map((id) => question(id, `right ${id}`));

function question(id: string, meaning: string): AnswerQuestion {
  return {
    id,
    said: `Said ${id}`,
    meaning,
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
