import type { PriceItem, VendorLine, Voice } from "@streetthai/content";
import { expect, test } from "vitest";
import { drillLength, priceQuestions } from "../src/features/price-drill/price-questions.ts";

test("each question plays the chosen voice's clip, and items without one are skipped", () => {
  const prices = [price(95, "male"), price(1000), price(15000, "female"), price(22000, "male")];

  const male = priceQuestions(prices, "male");

  expect(male.map(({ amount }) => amount)).toEqual([95, 22000]);
  expect(male.map(({ clipUrl }) => clipUrl)).toEqual([
    "/clips/95-male.mp3",
    "/clips/22000-male.mp3",
  ]);
  expect(priceQuestions(prices, "female").map(({ amount }) => amount)).toEqual([15000]);
});

test("four ascending options: the right amount plus three distractors from the loaded set, spread by question index", () => {
  const amounts = [20, 40, 14, 400, 44, 15, 50];
  const prices = amounts.map((amount) => price(amount, "female"));

  const questions = priceQuestions(prices, "female");

  expect(questions.map(({ options }) => options)).toEqual([
    [14, 15, 20, 40],
    [15, 20, 40, 44],
    [14, 40, 44, 50],
    [40, 44, 50, 400],
    [14, 44, 50, 400],
    [14, 15, 20, 400],
    [14, 15, 20, 50],
  ]);
  for (const { amount, options } of questions) {
    expect(options).toContain(amount);
    expect(new Set(options).size).toBe(4);
  }
  expect(priceQuestions(prices, "female")).toEqual(questions);
});

test("distractors come from every loaded amount, even ones the chosen voice cannot play, and never repeat an amount", () => {
  const prices = [price(95, "male"), price(1000), price(1000, "female"), price(15000, "female")];

  const [question] = priceQuestions(prices, "male");

  expect(question?.options).toEqual([95, 1000, 15000]);
});

test("a run stops at fifteen questions", () => {
  const prices = Array.from({ length: 20 }, (_, index) => price(index + 1, "male"));

  const questions = priceQuestions(prices, "male");

  expect(questions).toHaveLength(drillLength);
  expect(drillLength).toBe(15);
  expect(questions.at(-1)?.amount).toBe(15);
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
