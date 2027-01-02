import { expect, test } from "vitest";
import {
  bagsAt,
  comeTime,
  fallTime,
  fourthAt,
  hookOf,
  knob,
  peg,
  threeOnKnob,
} from "../src/features/acts/door-bags.ts";

const momentsUntil = (end: number) => Array.from({ length: end / 10 + 1 }, (_, i) => i * 10);
const lying = (ms: number) => bagsAt(ms).filter(({ above }) => above === 0).length;

test("one bag after the other lands on the knob, 330 ms apart", () => {
  const counts = momentsUntil(fallTime).map(lying);
  const landed = [1, 2, 3].map((bags) => counts.findIndex((count) => count >= bags) * 10);
  const [first = 0, second = 0, third = 0] = landed;
  expect([second - first, third - second]).toEqual([330, 330]);
});

test("in the end three bags hang still, and a fourth one on the peg", () => {
  for (const { above, swing } of bagsAt(fallTime)) {
    expect([above, Math.abs(swing) < 0.2]).toEqual([0, true]);
  }
  const fourth = fourthAt(comeTime);
  expect([fourth.open, Math.abs(fourth.swing) < 0.2, hookOf(fourth)]).toEqual([1, true, peg]);
});

test("the door is open before anything comes through it", () => {
  const atStart = momentsUntil(comeTime).find((ms) => fourthAt(ms).way > 0.02) ?? 0;
  expect(fourthAt(atStart).open).toBeGreaterThan(0.95);
});

test("the fourth bag never comes nearer to the gecko than on the peg", () => {
  const nearest = Math.min(...momentsUntil(comeTime).map((ms) => hookOf(fourthAt(ms))[0]));
  expect(nearest).toBe(peg[0]);
  expect(peg[0]).toBeLessThan(knob[0] + Math.min(...threeOnKnob.map(([x]) => x)) - 25);
});
