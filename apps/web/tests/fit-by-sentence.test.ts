import { expect, test } from "vitest";
import { fitBySentence } from "../src/features/one-phrase/fit-by-sentence.ts";

const line = {
  words: [2, 2, 2, 1, 2, 2],
  meanings: [0, 0, 0, 0, 0, 0],
  wordGap: 0.36,
  width: 256,
  largest: 46,
  largestInRows: 34,
  least: 24,
};

test("the second row starts with the second sentence, with words that are nearly as large", () => {
  expect(fitBySentence([])(line)).toMatchObject({
    word: 34,
    rows: [
      [0, 1, 2],
      [3, 4, 5],
    ],
  });
  expect(fitBySentence([2])(line)).toMatchObject({
    word: 31,
    rows: [
      [0, 1],
      [2, 3, 4, 5],
    ],
  });
});

test("a sentence that would make the words much smaller starts no row", () => {
  expect(fitBySentence([1])(line)).toEqual(fitBySentence([])(line));
});

test("a line that fits one row stays in it", () => {
  const wide = { ...line, width: 1000 };
  expect(fitBySentence([2])(wide).rows).toEqual([[0, 1, 2, 3, 4, 5]]);
});

test("a meaning that is wider than its word counts for the row that the sentence starts", () => {
  const { rows, word, advances } = fitBySentence([2])({
    ...line,
    width: 300,
    meanings: [0, 0, 90, 0, 60, 0],
  });
  const widest = Math.max(
    ...rows.map((row) => row.reduce((sum, index) => sum + (advances[index] ?? 0), 0)),
  );
  expect(widest - line.wordGap * word).toBeLessThanOrEqual(300);
});
