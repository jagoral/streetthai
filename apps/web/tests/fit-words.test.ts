import { expect, test } from "vitest";
import { fitWords } from "../src/features/daily-talk/fit-words.ts";

const line = {
  words: [2, 2, 2, 2, 1],
  meanings: [0, 0, 0, 0, 0],
  wordGap: 0.36,
  largest: 46,
  largestInRows: 34,
  least: 24,
};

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

test("two rows are never as large as one may be, so that the picture keeps its room", () => {
  const rows = [
    [0, 1],
    [2, 3, 4],
  ];
  expect(fitWords({ ...line, width: 240, rows })).toMatchObject({ word: 34, rows });
  const low = { ...line, largestInRows: 20, width: 240 };
  expect(fitWords({ ...low, rows })).toMatchObject({ word: 20, rows });
  expect(fitWords({ ...low, width: 200 }).word).toBe(20);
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

test("letters that a browser may draw wider make the words a little smaller, and never the rows more", () => {
  const spare = line.words.map(() => 2.5);
  const oneRow = fitWords({ ...line, width: 300, spare });
  expect(oneRow).toMatchObject({ word: 27, rows: [[0, 1, 2, 3, 4]] });
  const atLeast = { ...line, width: 252 };
  expect(fitWords(atLeast)).toMatchObject({ word: 24, rows: [[0, 1, 2, 3, 4]] });
  expect(fitWords({ ...atLeast, spare })).toMatchObject({ word: 22, rows: [[0, 1, 2, 3, 4]] });
});
