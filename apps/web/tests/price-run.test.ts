import { expect, test } from "vitest";
import {
  keepRun,
  keptRun,
  missedPrices,
  startRun,
  vendorLine,
  type PriceRun,
} from "../src/features/price-drill/price-run.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { packPrices, pricesWithClips } from "./price-content.ts";
import { unmixed } from "./random-from.ts";

test("a price without a clip in the new voice is said in the voice the run started with", () => {
  const prices = packPrices().map((item) => {
    const { male, female } = item.lines;
    if (item.id !== "baht-40" || male === undefined || female === undefined) return item;
    return { ...item, lines: { male, female: { ...female, clip: undefined } } };
  });
  const { questions } = startRun(prices, "male", unmixed);
  const inOldVoice = questions.filter(
    (question) => vendorLine(prices, question, "female") === question.line,
  );
  expect(questions).toHaveLength(15);
  expect(inOldVoice.map(({ id }) => id)).toEqual(["baht-40"]);
});

test("a run is kept until it is finished", () => {
  const memory = createStageMemory();
  const run: PriceRun = { ...startRun(pricesWithClips(), "male", unmixed), index: 1, picks: [95] };
  keepRun(memory, run);
  expect(keptRun(memory)).toBe(run);
  expect(keptRun(createStageMemory())).toBeUndefined();
  keepRun(memory, { ...run, index: 2, picks: [95, 1000] });
  expect(keptRun(memory)).toBeUndefined();
});

test("the missed prices keep their place in the run and what was picked", () => {
  const run: PriceRun = {
    ...startRun(pricesWithClips(), "male", unmixed),
    index: 2,
    picks: [95, 22000],
  };
  expect(
    missedPrices(run).map(({ index, question, picked }) => [index, question.amount, picked]),
  ).toEqual([[1, 1000, 22000]]);
});
