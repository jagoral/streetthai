import { expect, test } from "vitest";
import { learnerDay } from "../src/features/days/learner-day.ts";

test("rule 18: the day changes at 4 in the morning, by the clock of the phone", () => {
  expect(learnerDay(new Date(2027, 0, 2, 23, 50))).toBe("2027-01-02");
  expect(learnerDay(new Date(2027, 0, 3, 0, 0))).toBe("2027-01-02");
  expect(learnerDay(new Date(2027, 0, 3, 3, 59, 59, 999))).toBe("2027-01-02");
  expect(learnerDay(new Date(2027, 0, 3, 4, 0))).toBe("2027-01-03");
});

test("the night before the first of a month belongs to the last day of the month before", () => {
  expect(learnerDay(new Date(2027, 0, 1, 2))).toBe("2026-12-31");
  expect(learnerDay(new Date(2028, 2, 1, 3))).toBe("2028-02-29");
});
