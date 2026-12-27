import { expect, test } from "vitest";
import {
  keepRun,
  keptRun,
  missedPrices,
  startRun,
  type PriceRound,
} from "../src/features/price-drill/price-run.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { pricesWithClips } from "./price-content.ts";
import { unmixed } from "./random-from.ts";

test("a run is kept until it is finished", () => {
  const memory = createStageMemory();
  const run: PriceRound = { ...startRun(pricesWithClips(), unmixed), index: 1, picks: [95] };
  keepRun(memory, run);
  expect(keptRun(memory)).toBe(run);
  expect(keptRun(createStageMemory())).toBeUndefined();
  keepRun(memory, { ...run, index: run.questions.length });
  expect(keptRun(memory)).toBeUndefined();
});

test("the missed prices keep their place in the run and what was picked", () => {
  const run: PriceRound = {
    ...startRun(pricesWithClips(), unmixed),
    index: 2,
    picks: [95, 22000],
  };
  expect(
    missedPrices(run).map(({ index, question, picked }) => [index, question.amount, picked]),
  ).toEqual([[1, 1000, 22000]]);
});
