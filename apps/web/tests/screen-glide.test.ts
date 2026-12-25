import { expect, test } from "vitest";
import { createScreenGlide, type ScreenGlide } from "../src/features/sounds/screen-glide.ts";

test("the old words are gone after 90 ms, 24 px on, and the new ones stand after 270", () => {
  const glide = createScreenGlide(4, 0);
  glide.go(1, "next");
  expect(glide.look(1)).toEqual({ x: 24, strength: 0 });
  glide.advance(90);
  expect(glide.look(0)).toEqual({ x: -24, strength: 0 });
  expect(glide.look(1)).toEqual({ x: 24, strength: 0 });
  expect(glide.isStill).toBe(false);
  glide.advance(180);
  expect(glide.look(1)).toEqual({ x: 0, strength: 1 });
  expect(glide.isStill).toBe(true);
});

test("the way back runs to the other side", () => {
  const glide = createScreenGlide(4, 2);
  glide.go(1, "back");
  expect(glide.look(1).x).toBe(-24);
  glide.advance(90);
  expect(glide.look(2).x).toBe(24);
});

test("a change during a change starts from what is there, and the last one wins", () => {
  const glide = createScreenGlide(4, 0);
  glide.go(1, "next");
  glide.advance(150);
  const caught = glide.look(1);
  expect(caught.strength).toBeGreaterThan(0);
  glide.go(0, "back");
  expect(glide.look(1)).toEqual(caught);
  glide.advance(400);
  expect([glide.look(0), glide.look(1).strength]).toEqual([{ x: 0, strength: 1 }, 0]);
});

test("two changes within 90 ms leave one screen, whatever the second one is", () => {
  for (const [first, second, way] of [
    [1, 2, "next"],
    [2, 0, "back"],
    [1, 0, "back"],
    [1, 3, "swipe"],
  ] as const) {
    const glide = createScreenGlide(4, 0);
    glide.go(first, "next");
    glide.advance(50);
    glide.go(second, way);
    glide.advance(600);
    const strengths = [0, 1, 2, 3].map((screen) => glide.look(screen).strength);
    expect(strengths).toEqual([0, 1, 2, 3].map((screen) => (screen === second ? 1 : 0)));
    expect(glide.isStill).toBe(true);
  }
});

test("old words that are still there come back without a wait", () => {
  const glide = createScreenGlide(4, 0);
  glide.go(1, "next");
  glide.advance(40);
  const { strength } = glide.look(0);
  glide.go(0, "back");
  glide.advance(20);
  expect(glide.look(0).strength).toBeGreaterThan(strength);
});

test("words that a finger takes while they come in go on coming in", () => {
  const glide = createScreenGlide(4, 0);
  glide.go(1, "next");
  glide.advance(110);
  const { x, strength } = glide.look(1);
  glide.drag(0, 0);
  glide.drag(-5, 16);
  expect(glide.look(1)).toEqual({ x: x - 5, strength });
  glide.advance(200);
  expect(glide.look(1)).toEqual({ x: x - 5, strength: 1 });
});

test("the words follow the finger, and keep its speed for 90 ms, 48 px at most", () => {
  const glide = createScreenGlide(4, 1);
  drag(glide, -70, 50);
  expect(glide.look(1).x).toBe(-70);
  expect(glide.isStill).toBe(false);
  glide.go(2, "swipe");
  glide.advance(90);
  expect(glide.look(1).x).toBeCloseTo(-118);
  const slow = createScreenGlide(4, 1);
  drag(slow, -70, 100);
  slow.drag(-70, 400);
  slow.go(2, "swipe");
  slow.advance(90);
  expect(slow.look(1).x).toBeCloseTo(-94);
});

test("at both ends they follow a quarter of the way, 24 px at most, and spring back", () => {
  const glide = createScreenGlide(4, 0);
  drag(glide, 40, 100);
  expect(glide.look(0).x).toBe(10);
  glide.drag(400, 200);
  expect(glide.look(0).x).toBe(24);
  glide.letGo(false);
  glide.advance(500);
  expect([glide.look(0), glide.isStill]).toEqual([{ x: 0, strength: 1 }, true]);
});

test("words that are thrown back keep the speed of the finger, and slowly given back ones start from rest", () => {
  const thrown = createScreenGlide(4, 1);
  drag(thrown, -60, 40);
  thrown.drag(-40, 60);
  thrown.letGo(false);
  thrown.advance(10);
  expect(thrown.look(1).x).toBeGreaterThan(-32);
  const slow = createScreenGlide(4, 1);
  drag(slow, -40, 40);
  slow.letGo(true);
  slow.advance(10);
  expect(slow.look(1).x).toBeLessThan(-39);
  thrown.advance(420);
  expect(thrown.look(1).x).toBe(0);
});

test("an arrow key changes the screen at once", () => {
  const glide = createScreenGlide(4, 0);
  glide.go(1, "at-once");
  expect([glide.look(0).strength, glide.look(1), glide.isStill]).toEqual([
    0,
    { x: 0, strength: 1 },
    true,
  ]);
});

function drag(glide: ScreenGlide, to: number, time: number): void {
  glide.drag(0, 0);
  glide.drag(to, time);
}
