import { describe, expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import { lineWords, numberWords, parseStudioPack, type LineWord } from "../index.ts";

const values = new Map(
  [
    ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"],
    ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"],
  ].flatMap((names, row) =>
    names.map((name, index) => [name, row === 0 ? index + 1 : (index + 2) * 10] as const),
  ),
);
const units = new Map([
  ["hundred", 100],
  ["thousand", 1000],
]);

const packs = await Promise.all(
  committedLibrary.entries.map(async (entry) => parseStudioPack(await entry.load())),
);
const prices = packs.flatMap((pack) => pack.prices);

describe("the number words of a price", () => {
  test("add up to its amount in both voices of every committed price", () => {
    expect(prices.length).toBeGreaterThan(0);
    const wrong = prices.flatMap(({ id, amount, lines }) =>
      Object.values(lines).flatMap((line) => {
        const said = amountOf(numberWords(line));
        return said === amount ? [] : [`${id} says ${said}`];
      }),
    );
    expect(wrong).toEqual([]);
  });

  test("stand side by side, so one part of the line can be marked", () => {
    const apart = prices.filter(({ lines }) =>
      Object.values(lines).some((line) => {
        const number = numberWords(line);
        const from = lineWords(line).findIndex((word) => word.from === number[0]?.from);
        return number.some((word, index) => lineWords(line)[from + index]?.from !== word.from);
      }),
    );
    expect(apart.map(({ id }) => id)).toEqual([]);
  });

  test("are none in a line without Word Meanings", () => {
    const syllables = [{ soundSpelling: "sìp", tone: "low", joinsNext: false } as const];
    expect(numberWords({ syllables })).toEqual([]);
    expect(numberWords({ syllables, wordMeanings: ["ten"] })).toHaveLength(1);
  });
});

/** What number words say. A unit and one digit alone are a short form: "thousand two" is 1,200. */
function amountOf(words: readonly LineWord[]): number {
  const meanings = words.map(({ meaning = "" }) => meaning);
  const [unit = 0, digit = 0] = [units.get(meanings[0] ?? ""), values.get(meanings[1] ?? "")];
  if (meanings.length === 2 && unit > 0 && digit > 0 && digit < 10) {
    return digit === 1 ? unit : unit + (digit * unit) / 10;
  }
  let total = 0;
  let count = 0;
  for (const meaning of meanings) {
    const size = units.get(meaning);
    if (size === undefined) {
      count += values.get(meaning) ?? Number.NaN;
      continue;
    }
    total += Math.max(count, 1) * size;
    count = 0;
  }
  return total + count;
}
