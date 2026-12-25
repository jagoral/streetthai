import { expect, test } from "vitest";
import { peekShift } from "../src/features/answer-drill/use-peek.ts";

const rows = [
  { top: 200, bottom: 360 },
  { top: 368, bottom: 528 },
  { top: 536, bottom: 696 },
];

test("a list that ends above the buttons stays where it is", () => {
  expect([peekShift(rows, 696), peekShift([], 300)]).toEqual([0, 0]);
});

test("a list that the buttons cut in the middle of a row stays where it is", () => {
  expect(peekShift(rows, 450)).toBe(0);
});

test.each([360, 370, 400, 520, 530, 560, 590, 680])(
  "with the buttons at %i px they cut through a row, and the list moves by 44 px at most",
  (fold) => {
    const shift = peekShift(rows, fold);
    expect(Math.abs(shift)).toBeLessThanOrEqual(44);
    const cut = rows.filter(({ top, bottom }) => {
      return top - shift + 56 <= fold && bottom - shift - 20 >= fold;
    });
    expect(cut).toHaveLength(1);
  },
);
