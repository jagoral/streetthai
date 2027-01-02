import { array, assert, constantFrom, double, integer, property, record } from "fast-check";
import { expect, test } from "vitest";
import { fitThai, thaiLineHeight } from "../src/features/lines/fit-thai.ts";

const phone = { width: 342, height: 620, largestFontSize: 112 };

test("a short line stands on one row, so that the polite word is not alone", () => {
  const { fontSize, rows } = fitThai([1.1, 1.6, 1.2], phone);
  expect(rows).toEqual([[0, 1, 2]]);
  expect(fontSize).toBe(87);
});

test("the polite word gets its own row when the letters would fall under 72 px otherwise", () => {
  const { fontSize, rows } = fitThai([1.6, 1.7, 3.9, 1.7, 1.2], phone);
  expect(rows.at(-1)).toEqual([3, 4]);
  expect(fontSize).toBe(87);
  const long = fitThai([4, 4, 1.2], phone);
  expect(long.rows).toEqual([[0], [1], [2]]);
  expect(long.fontSize).toBe(85);
});

test("the letters are never larger than the room says, and larger on a laptop", () => {
  expect(fitThai([1], phone).fontSize).toBe(112);
  expect(fitThai([1, 1.2], { width: 1300, height: 600, largestFontSize: 230 }).fontSize).toBe(230);
});

test("a line of any length fits its room, in its own order, or has the smallest letters", () => {
  const words = array(double({ min: 0.3, max: 6, noNaN: true }), {
    minLength: 1,
    maxLength: 16,
  });
  const room = record({
    width: integer({ min: 240, max: 1400 }),
    height: integer({ min: 200, max: 1000 }),
    largestFontSize: constantFrom(112, 230),
  });
  assert(
    property(words, room, (line, at) => {
      const { fontSize, rows } = fitThai(line, at);
      expect(rows.flat()).toEqual(line.map((_, index) => index));
      if (fontSize === 32) return;
      expect(fontSize).toBeLessThanOrEqual(at.largestFontSize);
      expect(rows.length * fontSize * thaiLineHeight).toBeLessThanOrEqual(at.height);
      const widest = Math.max(
        ...rows.map((row) => row.reduce((sum, i) => sum + (line[i] ?? 0), 0)),
      );
      expect(widest * fontSize).toBeLessThanOrEqual(at.width + 1e-6);
    }),
    { seed: 20270102 },
  );
});
