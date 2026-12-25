import { voices } from "@streetthai/content";
import { expect, test } from "vitest";
import { numberSum } from "../src/features/price-drill/number-sum.ts";
import { committedPrices, pricesOf } from "./committed-prices.ts";
import { packPrices } from "./price-content.ts";

test.each([
  [14, "ten + four"],
  [20, "twenty"],
  [21, "twenty + one"],
  [40, "four × ten"],
  [250, "two hundred + fifty"],
])("%i is %s, and nothing was dropped", (amount, parts) => {
  expect(sumsOf(amount)).toEqual([
    { parts, isPlain: amount === 20, amount: `${amount}` },
    { parts, isPlain: amount === 20, amount: `${amount}` },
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
      expect(sum).toMatchObject({ parts, amount: digits, note: { kind: "short", dropped } });
      const note = sum?.note;
      if (note?.kind !== "short") throw new Error(`${amount} has no full form`);
      expect(note.full.startsWith(note.said)).toBe(true);
      expect(note.full.length).toBeGreaterThan(note.said.length + 1);
    }
  },
);

test.each([
  [100, "one-after", "101"],
  [105, "just-ones", "150"],
])("%i has a %s note, because it could be taken for %s", (amount, kind, notAmount) => {
  for (const sum of sumsOf(amount)) expect(sum?.note).toMatchObject({ kind, notAmount });
});

test("every committed price is explained, and only these need a note", () => {
  const all = committedPrices.map(({ amount }) => [amount, sumsOf(amount)] as const);
  expect(all.filter(([, sums]) => sums.includes(undefined))).toEqual([]);
  const noted = all.filter(([, sums]) => sums.some((sum) => sum?.note !== undefined));
  expect(noted.map(([amount]) => amount).toSorted((a, b) => a - b)).toEqual([
    100, 105, 120, 1200, 1500,
  ]);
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
