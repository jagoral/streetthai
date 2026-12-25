import { expect, test } from "vitest";
import {
  answerPrice,
  nextPrice,
  retryMissed,
  scoreOf,
  skipPrice,
  startTurns,
  stillMissed,
  type PriceTurns,
} from "../src/features/price-drill/price-turns.ts";
import { packPrices, pricesWithClips } from "./price-content.ts";
import { unmixed } from "./random-from.ts";

const prices = packPrices();

test("female and male take turns, and a price with one voice keeps that voice", () => {
  const { questions } = startTurns(prices, unmixed).round;
  expect(questions).toHaveLength(15);
  expect(questions.slice(0, 4).map(({ voice }) => voice)).toEqual([
    "female",
    "male",
    "female",
    "male",
  ]);
  const onlyMale = prices.map(({ lines: { male }, ...price }) => ({
    ...price,
    lines: male === undefined ? {} : { male },
  }));
  const said = startTurns(onlyMale, unmixed);
  expect(new Set(said.questions.map(({ voice }) => voice))).toEqual(new Set(["male"]));
});

test("Try again asks only the missed prices, in another order and voice, until none is left", () => {
  const first = answerAll(startTurns(prices, unmixed), new Set([0, 11]));
  expect(scoreOf(first)).toEqual({ heard: 13, of: 15 });

  const again = retryMissed(first, prices, unmixed);
  expect(again.round.questions.map(({ id, voice }) => [id, voice])).toEqual(
    [11, 0].map((index) => {
      const asked = first.questions[index];
      return [asked?.id, asked?.voice === "female" ? "male" : "female"];
    }),
  );
  const second = answerAll(again, new Set([0]));
  expect(scoreOf(second)).toEqual({ heard: 1, of: 2 });
  expect(stillMissed(second).map(({ index }) => index)).toEqual([11]);

  const third = answerAll(retryMissed(second, prices, unmixed), new Set());
  expect(scoreOf(third)).toEqual({ heard: 1, of: 1 });
  expect(stillMissed(third)).toEqual([]);
  expect(third.questions).toHaveLength(15);
});

test("a skipped price leaves the count and the run", () => {
  const turns = answerAll(skipPrice(startTurns(prices, unmixed)), new Set());
  expect(scoreOf(turns)).toEqual({ heard: 14, of: 14 });
  expect(turns.questions).toHaveLength(14);
});

test("a missed price that is skipped when it is asked again stays missed", () => {
  const missed = answerAll(startTurns(pricesWithClips(), unmixed), new Set([1]));
  const skipped = skipPrice(retryMissed(missed, pricesWithClips(), unmixed));
  expect(skipped.round.questions).toEqual([]);
  expect(stillMissed(skipped).map(({ index }) => index)).toEqual([1]);
  expect(scoreOf(skipped)).toEqual({ heard: 3, of: 4 });
});

function answerAll(start: PriceTurns, wrong: ReadonlySet<number>): PriceTurns {
  return start.round.questions.reduce((turns, { amount }, index) => {
    return nextPrice(answerPrice(turns, wrong.has(index) ? amount + 1 : amount));
  }, start);
}
