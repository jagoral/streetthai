import { expect, test } from "vitest";
import { flightOf, passes, type FlightKind } from "../src/features/conversation/ball-flight.ts";

const kinds = ["throw", "low", "back", "bend"] as const satisfies readonly FlightKind[];
const [from, to] = [
  { x: 360, y: 400 },
  { x: 24, y: 430 },
];
const still = { x: 0, y: 0 };

test.each(kinds)("a flight (%s) begins where the ball is and ends at its goal", (kind) => {
  for (const speed of [still, { x: 0.6, y: -0.9 }]) {
    const { ms, at } = flightOf({ from, to, kind, speed });
    expect(at(0)).toEqual(from);
    expect(at(ms).x).toBeCloseTo(to.x);
    expect(at(ms + 50).y).toBeCloseTo(to.y);
  }
});

test.each(kinds)("a tap in the air changes the way (%s) without a jump in speed", (kind) => {
  const speed = { x: -0.8, y: 0.5 };
  const { at } = flightOf({ from, to, kind, speed });
  const [here, next] = [at(0), at(1)];
  expect(next.x - here.x).toBeCloseTo(speed.x, 1);
  expect(next.y - here.y).toBeCloseTo(speed.y, 1);
});

test("a throw goes over both places at a steady pace across, and a higher one goes back", () => {
  const { ms, at } = flightOf({ from, to, kind: "throw", speed: still });
  const highest = (lift: number) => {
    const flight = flightOf({ from, to, kind: "throw", speed: still, lift });
    return Math.min(...Array.from({ length: 43 }, (_, index) => flight.at(index * 10).y));
  };
  expect(at(ms / 2).x).toBeCloseTo((from.x + to.x) / 2);
  expect(highest(1)).toBeLessThan(from.y - 80);
  expect(highest(1.5)).toBeLessThan(highest(1) - 30);
});

test("the wake of a throw reaches the near side first", () => {
  expect(passes({ from, to }, 360)).toBe(0);
  expect(passes({ from, to }, 192)).toBeCloseTo(0.5);
  expect(passes({ from: to, to }, 100), "straight up").toBe(0);
});
