import { voices } from "@streetthai/content";
import { expect, test } from "vitest";
import { numberSum } from "../src/features/price-drill/number-sum.ts";
import { committedPrices, pricesOf } from "./committed-prices.ts";
import { packPrices } from "./price-content.ts";

test.each([
  [14, "ten + four"],
  [21, "twenty + one"],
  [40, "forty"],
  [100, "one hundred"],
  [105, "one hundred + five"],
  [250, "two hundred + fifty"],
])("%i is %s, and nothing was dropped", (amount, parts) => {
  expect(sumsOf(amount)).toEqual([
    { parts, amount: `${amount}` },
    { parts, amount: `${amount}` },
  ]);
});

test.each([
  [120, "one hundred + twenty", "120", "ten"],
  [1200, "one thousand + two hundred", "1,200", "hundred"],
  [1500, "one thousand + five hundred", "1,500", "hundred"],
])(
  "%i was said short, and its full form ends with the dropped word",
  (amount, parts, digits, dropped) => {
    for (const sum of sumsOf(amount)) {
      expect(sum).toMatchObject({ parts, amount: digits, short: { dropped } });
      const { said = "", full = "" } = sum?.short ?? {};
      expect(full.startsWith(said)).toBe(true);
      expect(full.length).toBeGreaterThan(said.length + 1);
    }
  },
);

test("every committed price is explained, and only 120, 1200 and 1500 as short", () => {
  const all = committedPrices.map(({ amount }) => [amount, sumsOf(amount)] as const);
  expect(all.filter(([, sums]) => sums.includes(undefined))).toEqual([]);
  const short = all.filter(([, sums]) => sums.some((sum) => sum?.short !== undefined));
  expect(short.map(([amount]) => amount).toSorted((a, b) => a - b)).toEqual([120, 1200, 1500]);
});

test("a price without Word Meanings has no sum", () => {
  const [price] = packPrices();
  const line = price?.lines.male;
  expect(line && numberSum(line, 20, packPrices())).toBeUndefined();
});

function sumsOf(amount: number) {
  return pricesOf(amount).flatMap(({ lines }) =>
    voices.map((voice) => {
      const line = lines[voice];
      return line && numberSum(line, amount, committedPrices);
    }),
  );
}
