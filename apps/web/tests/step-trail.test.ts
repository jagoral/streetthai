import { expect, test } from "vitest";
import { trailOf } from "../src/features/build-up/step-trail.ts";

test("four steps make one line of 128 px, each stroke 26 wide and 34 from the one before", () => {
  const { width, starts, links, stops } = trailOf(["falling", "high", "low", "low"]);
  expect([width, starts]).toEqual([128, [0, 34, 68, 102]]);
  expect(links).toHaveLength(3);
  expect(stops.at(0)?.start).toBe(0);
  expect(stops.at(-1)?.end).toBe(1);
});

test("the ball rolls forward only, over 3 to 5 steps", () => {
  for (const tones of [
    ["mid", "rising", "mid"],
    ["low", "falling", "mid", "high", "rising"],
  ] as const) {
    const along = trailOf(tones).stops.flatMap(({ start, end }) => [start, end]);
    expect(along).toEqual(along.toSorted((one, other) => one - other));
    expect(new Set(along).size).toBe(tones.length * 2);
  }
});
