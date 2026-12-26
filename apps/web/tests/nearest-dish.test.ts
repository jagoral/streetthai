import { expect, test } from "vitest";
import { nearestDish, type DishBox } from "../src/features/food/nearest-dish.ts";

const star = box(0, 0, 400, 480);
const [first, second, third] = [box(420, 0), box(620, 0), box(820, 0)];
const [fourth, fifth] = [box(420, 260), box(620, 260)];
const nextStar = box(600, 600, 400, 480);
const boxes = [star, first, second, third, fourth, fifth, nextStar];

test("the arrows lead to the nearest plate in their direction, also beside a large one", () => {
  expect(step(star, "ArrowRight")).toBe(first);
  expect(step(first, "ArrowRight")).toBe(second);
  expect(step(second, "ArrowDown")).toBe(fifth);
  expect(step(fourth, "ArrowUp")).toBe(first);
  expect(step(fourth, "ArrowLeft")).toBe(star);
  expect(step(fifth, "ArrowDown")).toBe(nextStar);
  expect(step(star, "ArrowDown")).toBe(nextStar);
});

test("at the edge of the menu and with another key nothing is next", () => {
  expect(step(star, "ArrowLeft")).toBeUndefined();
  expect(step(star, "ArrowUp")).toBeUndefined();
  expect(step(third, "ArrowRight")).toBeUndefined();
  expect(step(nextStar, "ArrowLeft")).toBeUndefined();
  expect(step(nextStar, "ArrowDown")).toBeUndefined();
  expect(step(star, "Enter")).toBeUndefined();
  expect(nearestDish(boxes, -1, "ArrowDown")).toBeUndefined();
});

function box(left: number, top: number, width = 180, height = 240): DishBox {
  return { left, top, width, height };
}

function step(from: DishBox, key: string): DishBox | undefined {
  const next = nearestDish(boxes, boxes.indexOf(from), key);
  return next === undefined ? undefined : boxes[next];
}
