import type { PriceItem, VendorLine, Voice } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  askedAnew,
  canBeConfused,
  drillLength,
  priceQuestions,
} from "../src/features/price-drill/price-questions.ts";
import { isFirstSentence } from "../src/features/price-drill/bare-numbers.ts";
import { committedDrillPrices, committedPrices } from "./committed-prices.ts";
import { randomFrom, unmixed } from "./random-from.ts";

test("each question plays the chosen voice's clip, and items without one are skipped", () => {
  const prices = [price(95, "male"), price(1000), price(15000, "female"), price(22000, "male")];

  const male = priceQuestions(prices, "male", unmixed);

  expect(male.map(({ amount }) => amount)).toEqual([95, 22000]);
  expect(male.map(({ clipUrl }) => clipUrl)).toEqual([
    "/clips/95-male.mp3",
    "/clips/22000-male.mp3",
  ]);
  expect(priceQuestions(prices, "female", unmixed).map(({ amount }) => amount)).toEqual([15000]);
});

test("every run has another order inside each length, other wrong amounts, and other places", () => {
  const runs = Array.from({ length: 20 }, (_, seed) =>
    priceQuestions(committedPrices, "male", randomFrom(seed + 1)),
  );
  for (const run of runs) {
    const lengths = run.map(({ amount }) => `${amount}`.length);
    expect(lengths).toEqual(lengths.toSorted((one, other) => one - other));
    expect(run).toHaveLength(drillLength);
    for (const { amount, options } of run) {
      expect(options).toContain(amount);
      expect(new Set(options).size).toBe(4);
    }
  }
  expect(new Set(runs.map((run) => run.map(({ amount }) => amount).join())).size).toBe(20);
  for (const { id } of committedPrices) {
    const asked = runs.flat().filter((question) => question.id === id);
    const places = asked.map(({ amount, options }) => options.indexOf(amount));
    const besides = asked.map(({ options }) => options.toSorted((a, b) => a - b).join());
    expect(new Set(places).size).toBeGreaterThan(1);
    expect(new Set(besides).size).toBeGreaterThan(3);
  }
});

test("a run opens with a number that Numbers has taught, then come tens, then teens, then the rest", () => {
  const groups = [[20], [40, 50, 60], [14, 15, 16], [21, 95]];
  const opened = new Set<string>();
  for (let seed = 1; seed <= 50; seed += 1) {
    const run = priceQuestions(committedPrices, "male", randomFrom(seed));
    const short = run.map(({ amount }) => amount).filter((amount) => amount < 100);
    const places = short.map((amount) => groups.findIndex((group) => group.includes(amount)));
    expect(places).not.toContain(-1);
    expect(places).toEqual(places.toSorted((one, other) => one - other));
    opened.add(short.filter((amount) => [40, 50, 60].includes(amount)).join());
  }
  expect(opened.size).toBeGreaterThan(3);
});

test("only the first sentence after the bare numbers is new, and only in a run that has them", () => {
  expect(newAt(committedDrillPrices)).toEqual([2]);
  expect(newAt(committedPrices)).toEqual([]);
});

test("when a run leaves a price out, it is never the one that Numbers has taught", () => {
  expect(committedPrices.length).toBeGreaterThan(drillLength);
  for (let run = 1; run <= 100; run += 1) {
    const random = randomFrom(run * 20_000_003);
    expect(priceQuestions(committedPrices, "male", random)[0]?.amount).toBe(20);
  }
});

test("the taught number never stands beside two amounts of the same words", () => {
  for (let seed = 1; seed <= 200; seed += 1) {
    const run = priceQuestions(committedPrices, "male", randomFrom(seed));
    const options = run.find(({ amount }) => amount === 20)?.options ?? [];
    for (const [teen, ten] of [
      [14, 40],
      [15, 50],
      [16, 60],
    ] as const) {
      expect(options.includes(teen) && options.includes(ten)).toBe(false);
    }
  }
});

test("the same random numbers give the same run", () => {
  const [one, other] = [1, 2].map(() => priceQuestions(committedPrices, "male", randomFrom(5)));
  expect(one).toEqual(other);
});

test("two amounts of the same words in the other order always stand together", () => {
  const run = priceQuestions(committedPrices, "male", randomFrom(9));
  for (const [amount, twin] of [
    [14, 40],
    [40, 14],
    [15, 50],
    [60, 16],
  ] as const) {
    const again = askedAnew(committedPrices, run, randomFrom(amount));
    for (const questions of [run, again]) {
      expect(questions.find((question) => question.amount === amount)?.options ?? [twin]).toContain(
        twin,
      );
    }
  }
});

test("a price of two digits never stands beside a longer one in a full run", () => {
  for (let seed = 1; seed <= 50; seed += 1) {
    const run = priceQuestions(committedPrices, "male", randomFrom(seed));
    const short = run.filter(({ amount }) => amount < 100).flatMap(({ options }) => options);
    expect(Math.max(...short)).toBeLessThan(100);
  }
});

test("asked anew, the order opens with another price, and the wrong amounts are asked again too", () => {
  for (let seed = 1; seed <= 50; seed += 1) {
    const random = randomFrom(seed);
    const before = priceQuestions(committedPrices, "male", random).slice(3, 11);
    const after = askedAnew(committedPrices, before, random);
    expect(after.map(({ id }) => id).toSorted()).toEqual(before.map(({ id }) => id).toSorted());
    expect(after[0]?.id).not.toBe(before[0]?.id);
    const listed = before.map(({ amount }) => amount);
    for (const { options } of after) {
      expect(options.filter((amount) => listed.includes(amount)).length).toBeGreaterThanOrEqual(3);
    }
  }
});

test("two prices that a short form can mix up never stand side by side", () => {
  expect(canBeConfused(105, 150)).toBe(true);
  expect(canBeConfused(150, 105)).toBe(true);
  expect(canBeConfused(1002, 1200)).toBe(true);
  expect(canBeConfused(205, 150)).toBe(false);
  expect(canBeConfused(100, 105)).toBe(false);
  expect(canBeConfused(14, 40)).toBe(false);
  for (let seed = 1; seed <= 200; seed += 1) {
    const random = randomFrom(seed);
    const run = priceQuestions(committedPrices, "female", random);
    for (const { options } of [...run, ...askedAnew(committedPrices, run, random)]) {
      expect(options).toHaveLength(4);
      expect(options.some((one) => options.some((other) => canBeConfused(one, other)))).toBe(false);
    }
  }
});

test("distractors come from every loaded amount, even ones the chosen voice cannot play, and never repeat an amount", () => {
  const prices = [price(95, "male"), price(1000), price(1000, "female"), price(15000, "female")];

  const [question] = priceQuestions(prices, "male", unmixed);

  expect(question?.options).toEqual([95, 1000, 15000]);
});

test("a run stops at fifteen questions", () => {
  const prices = Array.from({ length: 20 }, (_, index) => price(index + 1, "male"));

  const questions = priceQuestions(prices, "male", unmixed);

  expect(questions).toHaveLength(drillLength);
  expect(drillLength).toBe(15);
  const asked = questions.map(({ amount }) => amount).toSorted((one, other) => one - other);
  expect(asked).toEqual([...prices.slice(0, 14).map(({ amount }) => amount), 20]);
});

function price(amount: number, clipVoice?: Voice): PriceItem {
  const line: VendorLine = { thai: "", syllables: [] };
  const voiced: VendorLine =
    clipVoice === undefined
      ? line
      : { ...line, clip: { url: `/clips/${amount}-${clipVoice}.mp3`, source: "preview" } };
  return {
    id: `baht-${amount}`,
    status: "placeholder",
    amount,
    lines: clipVoice === "female" ? { female: voiced } : { male: voiced },
  };
}

/** The questions of a run of `prices` that say that the number is now in a sentence. */
function newAt(prices: readonly PriceItem[]): readonly number[] {
  const questions = priceQuestions(prices, "male", unmixed);
  return questions.flatMap((_question, index) =>
    isFirstSentence(questions, index) ? [index] : [],
  );
}
