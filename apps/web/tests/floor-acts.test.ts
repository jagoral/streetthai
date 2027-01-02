import { expect, test } from "vitest";
import { createFloorScene, type FloorAct } from "../src/features/acts/floor/floor-acts.ts";

const acts: readonly FloorAct[] = ["tortoise-sets-off", "tortoise-is-back", "cat-on-router"];

/** The act in frames of 20 ms, until nothing moves any more. */
function framesOf(act: FloorAct) {
  const scene = createFloorScene(act);
  const frames = [scene.parts()];
  while (!scene.isStill && frames.length < 1000) {
    scene.advance(20);
    frames.push(scene.parts());
  }
  return frames;
}

type Frame = ReturnType<typeof framesOf>[number];

const numbersOf = (frame: Frame | undefined, part: string) =>
  (frame?.get(part)?.transform?.match(/-?\d+\.\d+/g) ?? []).map(Number);

const placeOf = (frame: Frame | undefined, part: string) => numbersOf(frame, part).slice(-2);

test.each(acts)("%s comes to an end within 13 seconds, and no part of it jumps", (act) => {
  const frames = framesOf(act);
  expect(frames.length).toBeLessThan(13_000 / 20);
  const jumps = frames.slice(1).flatMap((frame, i) =>
    [...frame.keys()].flatMap((part) => {
      const before = placeOf(frames[i], part);
      const far = placeOf(frame, part).map((at, axis) => Math.abs(at - (before[axis] ?? at)));
      return Math.max(0, ...far) > 10 ? [`${part} at ${(i + 1) * 20} ms`] : [];
    }),
  );
  expect(jumps).toEqual([]);
});

const feet = ["far-back", "far-front", "near-back", "near-front"].map((one) => `foot-${one}`);
const isOut = (frame: Frame) => (numbersOf(frame, "leg-far-back")[0] ?? 0) > 0.99;

test.each(["tortoise-sets-off", "tortoise-is-back"] as const)(
  "in %s a foot stands still until its next step, and the tortoise ends in its shell",
  (act) => {
    const frames = framesOf(act);
    const walking = frames.filter(isOut);
    const going = walking.slice(1).map((frame, i) => {
      const moved = (foot: string) => {
        const [[now = 0], [before = 0]] = [placeOf(frame, foot), placeOf(walking[i], foot)];
        return Math.abs(now - before) > 0.02;
      };
      return feet.filter(moved).length;
    });
    expect(Math.max(...going)).toBeLessThanOrEqual(2);
    expect(frames.at(-1)?.get("tail")?.seen).toBe(0);
  },
);

test("the cat sleeps on the router in the end, and no light of it is on", () => {
  const last = framesOf("cat-on-router").at(-1);
  const seen = (part: string) => last?.get(part)?.seen;
  expect([seen("asleep"), seen("awake")]).toEqual([1, 0]);
  expect([0, 1, 2].map((light) => seen(`light-${light}`))).toEqual([0, 0, 0]);
});
