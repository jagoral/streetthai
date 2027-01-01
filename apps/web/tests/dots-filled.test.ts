import { expect, test } from "vitest";
import { dotCount, dotsFilled } from "../src/features/daily-talk/dots-filled.ts";

test("twelve dots fill evenly in one and a half times the recording", () => {
  const filled = (ms: number) => dotsFilled(ms, 1700);
  expect([0, 212, 213, 1274, 1275, 2549, 2550].map(filled)).toEqual([0, 0, 1, 5, 6, 11, 12]);
});

test("after that one fills each second, and the last one never does by the clock", () => {
  const filled = (ms: number) => dotsFilled(ms, 1700);
  expect([3549, 3550, 4550, 5550, 15_000, 19_999].map(filled)).toEqual([12, 13, 14, 15, 15, 15]);
  expect(dotCount).toBe(16);
});
