import { expect, test } from "vitest";
import { EmptyTableScene } from "../src/features/acts/empty-table.ts";
import type { PartsScene } from "../src/features/acts/parts-scene.ts";
import { SeaScene } from "../src/features/acts/sea/sea-scene.ts";

/** The scene in frames of 20 ms, until nothing moves any more. */
function framesOf(scene: PartsScene) {
  const frames = [scene.parts()];
  while (!scene.isStill && frames.length < 1000) {
    scene.advance(20);
    frames.push(scene.parts());
  }
  return frames;
}

const degrees = (turn = "") => Number(/rotate\((\S+)\)/.exec(turn)?.[1] ?? Number.NaN);

test("after the wave everything lies as before, so the still picture can come back", () => {
  const frames = framesOf(new SeaScene());
  expect(frames.length).toBeLessThan(6500 / 20);
  const [first, last] = [frames[0], frames.at(-1)];
  for (const part of ["back", "head", "thigh-near", "shin-near", "foot-near", "foot-far"]) {
    const [before, after] = [first, last].map((frame) => degrees(frame?.get(part)?.transform));
    expect(after).toBeCloseTo(before ?? Number.NaN, 1);
  }
  for (const part of ["water", "foam", "wet"]) expect(last?.get(part)?.seen).toBeCloseTo(0, 1);
});

test("the water never comes further than the knees of the tortoise, and its head stays dry", () => {
  const outlines = framesOf(new SeaScene()).flatMap((frame) => frame.get("water")?.path ?? []);
  const points = outlines.flatMap((path) =>
    [...path.matchAll(/([\d.]+) ([\d.]+)/g)].map(([, x]) => Number(x)),
  );
  expect(Math.min(...points)).toBe(44);
});

test("a voice ends the wave within half a second", () => {
  const scene = new SeaScene();
  scene.advance(900);
  scene.hurry();
  expect(framesOf(scene).length).toBeLessThan(500 / 20);
});

test("the cat looks at both ends of the table, shrugs once, and is still within eight seconds", () => {
  const frames = framesOf(new EmptyTableScene());
  expect(frames.length).toBeLessThan(8000 / 20);
  const heightOf = (paw: string) =>
    frames.map((frame) => Number(frame.get(paw)?.transform?.slice(0, -1).split(" ").at(-1)));
  const right = heightOf("paw-right");
  const raised = heightOf("paw-left").map((y, i) => y < -33 && (right[i] ?? 0) < -33);
  const times = raised.filter((isUp, i) => isUp && raised[i - 1] !== true).length;
  expect(times).toBe(1);
});
