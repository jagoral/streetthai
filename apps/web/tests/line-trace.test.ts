import { toneStrokePath } from "@streetthai/ui";
import { expect, test } from "vitest";
import { bendAt, bendTime } from "../src/features/sounds/line-bend.ts";
import { createLineTrace } from "../src/features/sounds/line-trace.ts";

test("the line of the first word starts as it is and arrives as the line of the second after 400 ms", () => {
  expect(numbersOf(bendAt("falling", "rising", 0).path)).toEqual(
    numbersOf(toneStrokePath("falling")),
  );
  const end = bendAt("falling", "rising", bendTime);
  expect(numbersOf(end.path)).toEqual(numbersOf(toneStrokePath("rising")));
  expect([end.share, end.letters]).toEqual([1, 1]);
});

test("place, shape and colour go one way only, and the letters come up from half of the way", () => {
  let last = 0;
  const early: number[] = [];
  for (let ms = 0; ms <= bendTime; ms += 10) {
    const { share, letters } = bendAt("falling", "rising", ms);
    expect(share).toBeGreaterThanOrEqual(last);
    if (share < 0.5) early.push(letters);
    last = share;
  }
  expect(early.length).toBeGreaterThan(5);
  expect(Math.max(...early)).toBeCloseTo(0.12);
});

test("the line slows down into its place and does not jump there with the last frame", () => {
  const last = bendAt("falling", "rising", bendTime - 16);
  const before = bendAt("falling", "rising", bendTime - 32);
  expect(1 - last.share).toBeLessThan(last.share - before.share);
});

test("the second word becomes a trace in 120 ms, and is whole again when the line has come", () => {
  const trace = createLineTrace("falling", "rising");
  trace.fade();
  trace.advance(60);
  expect(trace.look().letters).toBeCloseTo(0.56);
  trace.advance(60);
  expect(trace.look().letters).toBeCloseTo(0.12);
  expect(trace.look().line).toBeCloseTo(0.12);
  trace.bend();
  trace.advance(90);
  expect(trace.look().line, "its own line is gone after 90 ms").toBeCloseTo(0);
  expect(trace.look().bend?.share).toBeGreaterThan(0.3);
  trace.advance(310);
  expect(trace.look()).toEqual({ letters: 1, line: 1, bend: undefined });
  expect(trace.isStill).toBe(true);
});

test("a stop lets a line on its way arrive, while the word comes back in 120 ms", () => {
  const trace = createLineTrace("falling", "rising");
  trace.fade();
  trace.advance(200);
  trace.bend();
  trace.advance(50);
  trace.settle();
  trace.advance(120);
  expect(trace.look().letters).toBeCloseTo(1);
  expect(trace.look().bend, "the line goes on").toBeDefined();
  trace.advance(230);
  expect(trace.isStill).toBe(true);
});

test("a stop before the line has set off brings the trace back in 120 ms", () => {
  const trace = createLineTrace("falling", "rising");
  trace.fade();
  trace.advance(200);
  trace.settle();
  trace.advance(120);
  expect(trace.look()).toMatchObject({ letters: 1, line: 1 });
  expect(trace.isStill).toBe(true);
});

function numbersOf(path: string): readonly number[] {
  return [...path.matchAll(/-?[\d.]+/g)].map(([number]) => Number(Number(number).toFixed(3)));
}
