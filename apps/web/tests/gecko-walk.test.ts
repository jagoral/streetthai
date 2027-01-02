import { expect, test } from "vitest";
import { GeckoWalk, type GeckoPose, type Standing } from "../src/features/acts/gecko-walk.ts";
import type { Foot, Point } from "../src/features/acts/gecko-shapes.ts";

const start: Standing = { x: 44.02, y: 117.17, angle: -12, size: 0.36 };
const home = { x: 106, y: 104 };
const feet: readonly Foot[] = ["armNear", "armFar", "legNear", "legFar"];

test("a foot on the wall never slips while the body walks over it", () => {
  const walk = new GeckoWalk(start);
  walk.walkTo(home);
  const poses = posesOf(walk, 1500);
  const slips = feet.flatMap((foot) =>
    poses.slice(1).flatMap((pose, i) => {
      const before = poses[i];
      if (before === undefined || pose.feet[foot].lift > 0 || before.feet[foot].lift > 0) return [];
      const [a, b] = [onWall(before, foot), onWall(pose, foot)];
      return [Math.hypot(a[0] - b[0], a[1] - b[1])];
    }),
  );
  expect(slips.length).toBeGreaterThan(100);
  expect(Math.max(...slips)).toBeLessThan(0.001);
});

test("he arrives on the point, with every foot where his drawing has it", () => {
  const walk = new GeckoWalk(start);
  walk.walkTo(home);
  walk.pass(5000);
  expect(walk.isMoving).toBe(false);
  expect(roundedOf(walk.pose)).toEqual(roundedOf(new GeckoWalk({ ...start, ...home }).pose));
});

test("never more than two feet are in the air, and they are not on the same side", () => {
  const walk = new GeckoWalk(start);
  walk.walkTo(home);
  const inTheAir = posesOf(walk, 1500).map(liftedIn);
  expect([...new Set(inTheAir)].toSorted()).toEqual(["", "armFar legNear", "armNear legFar"]);
});

test.each([10, 90, 180, 250, 330, 400, 520, 640])(
  "a voice after %i ms stops him with a foot in the air, for as long as it lasts",
  (ms) => {
    const walk = new GeckoWalk(start);
    walk.walkTo(home);
    walk.pass(ms);
    walk.catch();
    walk.pass(300);
    const caught = walk.pose;
    expect([walk.isCaught, walk.isMoving]).toEqual([true, false]);
    expect(liftedIn(caught)).not.toBe("");
    walk.pass(60_000);
    expect(walk.pose).toEqual(caught);
  },
);

test("after the voice he only puts his foot down, and later walks the rest", () => {
  const walk = new GeckoWalk(start);
  walk.walkTo(home);
  walk.pass(300);
  walk.catch();
  walk.pass(2000);
  const { x } = walk.pose.standing;
  walk.release();
  walk.pass(4000);
  const { standing } = walk.pose;
  expect([walk.isMoving, liftedIn(walk.pose)]).toEqual([false, ""]);
  expect(standing.x - x).toBeLessThan(44 * 0.36);
  expect(standing.x).toBeLessThan(home.x - 10);
  walk.walkTo(home);
  walk.pass(4000);
  expect(roundedOf(walk.pose)).toEqual(roundedOf(new GeckoWalk({ ...start, ...home }).pose));
});

test("a blink is over by itself, and a look ends on its point", () => {
  const walk = new GeckoWalk({ ...start, ...home });
  walk.blink();
  walk.lookAt([3, 2], 5);
  walk.pass(80);
  expect(walk.pose.lid).toBeLessThan(0.1);
  walk.pass(3000);
  const { lid, look, nod } = walk.pose;
  expect([lid, look.map(Math.round), Math.round(nod)]).toEqual([1, [3, 2], 5]);
  expect(walk.isMoving).toBe(false);
});

function posesOf(walk: GeckoWalk, ms: number): readonly GeckoPose[] {
  return Array.from({ length: Math.ceil(ms / 8) }, () => {
    walk.pass(8);
    return walk.pose;
  });
}

function onWall({ standing, feet: its }: GeckoPose, foot: Foot): Point {
  const turn = (standing.angle * Math.PI) / 180;
  const [x, y] = its[foot].at;
  return [
    standing.x + (x * Math.cos(turn) - y * Math.sin(turn)) * standing.size,
    standing.y + (x * Math.sin(turn) + y * Math.cos(turn)) * standing.size,
  ];
}

function liftedIn(pose: GeckoPose): string {
  return feet.filter((foot) => pose.feet[foot].lift > 0).join(" ");
}

function roundedOf({ standing, feet: its, bend, sway, nod }: GeckoPose): readonly number[] {
  const points = feet.flatMap((foot) => its[foot].at);
  return [standing.x, standing.y, ...points, bend, sway, nod].map((value) =>
    Math.abs(Number(value.toFixed(1))),
  );
}
