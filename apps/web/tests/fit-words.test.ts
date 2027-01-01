import { expect, test } from "vitest";
import { fitWords } from "../src/features/daily-talk/fit-words.ts";

const line = { words: [2, 2, 2, 2, 1], meanings: [0, 0, 0, 0, 0], largest: 46, least: 24 };

test("a line stands in one row as large as it fits, and never larger than asked", () => {
  expect(fitWords({ ...line, width: 1000 })).toMatchObject({ word: 46, rows: [[0, 1, 2, 3, 4]] });
  const { word, rows } = fitWords({ ...line, width: 300 });
  expect(rows).toEqual([[0, 1, 2, 3, 4]]);
  expect(word).toBe(28);
});

test("a line whose words would be too small in one row breaks where its sense breaks", () => {
  const rows = [
    [0, 1, 2],
    [3, 4],
  ];
  expect(fitWords({ ...line, width: 220, rows })).toMatchObject({ word: 32, rows });
});

test("without a break by sense it fills two rows, and the polite word is not left alone", () => {
  const wide = { ...line, largest: 30, least: 28, width: 250 };
  expect(fitWords(wide).rows).toEqual([
    [0, 1, 2],
    [3, 4],
  ]);
});

test("a meaning that is wider than its word moves the next word on", () => {
  const { advances, word } = fitWords({ ...line, meanings: [0, 120, 0, 0, 90], width: 1000 });
  expect(word).toBe(46);
  expect(advances[1]).toBe(130);
  expect(advances[0]).toBe(109);
});

test("very large text takes as many rows as it needs, and no word leaves the page", () => {
  const meanings = [160, 180, 140, 190, 200];
  const { rows, word, advances } = fitWords({ ...line, meanings, width: 200 });
  expect(rows.flat()).toEqual([0, 1, 2, 3, 4]);
  expect(rows.every((row) => row.length === 1)).toBe(true);
  expect([word, advances.length]).toEqual([24, 5]);
});
