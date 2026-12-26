import { expect, test } from "vitest";
import {
  createToyStreet,
  legsApart,
  type ToyStreet,
} from "../src/features/two-words/toy-street.ts";
import type { Quality, ToyId } from "../src/features/two-words/two-words-library.ts";

const things: readonly ToyId[] = [
  "cat",
  "dog",
  "elephant",
  "sun",
  "tree",
  "shirt",
  "chair",
  "tuktuk",
  "mango",
  "banana",
];

const qualities: readonly Quality[] = [
  "big",
  "small",
  "long",
  "short",
  "heavy",
  "light",
  "fast",
  "slow",
];

const phone = { width: 390, ground: 640 };

function newStreet(): ToyStreet {
  return createToyStreet({ random: () => 0.5, makeNoise: () => undefined, isCalm: false });
}

function pass(street: ToyStreet, seconds: number, onStep: () => void = () => undefined): void {
  for (let step = 0; step < seconds * 60; step++) {
    street.step(1 / 60, phone);
    onStep();
  }
}

test("every thing keeps a size that can be painted, whatever word follows another", () => {
  for (const thing of things)
    for (const first of qualities)
      for (const second of qualities) {
        const street = newStreet();
        const toy = street.world.toys[thing];
        street.select(thing);
        street.change(thing, first);
        pass(street, 1.2);
        street.change(thing, second);
        pass(street, 1.2, () => {
          if (toy.grow.value <= 0 || legsApart(toy) <= 0 || !Number.isFinite(street.world.camera.x))
            throw new Error(`${thing} ${first} ${second}: ${toy.grow.value}, ${legsApart(toy)}`);
        });
      }
  expect.hasAssertions();
  expect(things).toHaveLength(10);
});

test("a change stays until its opposite comes", () => {
  const street = newStreet();
  const { tree } = street.world.toys;
  street.change("tree", "big");
  street.change("tree", "heavy");
  pass(street, 4);
  expect([...tree.qualities]).toEqual(["big", "heavy"]);
  expect(tree.grow.value).toBeGreaterThan(2);
  expect(tree.press.value).toBeGreaterThan(0.9);
  street.change("tree", "light");
  pass(street, 4);
  expect([...tree.qualities]).toEqual(["big", "light"]);
  expect(tree.lift.value).toBeGreaterThan(60);
  expect(tree.press.value).toBeCloseTo(0, 1);
});

test("the long cat meets its own tail", () => {
  const street = newStreet();
  const { cat } = street.world.toys;
  street.select("cat");
  street.change("cat", "long");
  pass(street, 5);
  expect(legsApart(cat)).toBeGreaterThan(1700);
});

test("the small sun makes the street cold, and starting again brings back the day", () => {
  const street = newStreet();
  street.change("sun", "small");
  pass(street, 4);
  expect(street.world.weather.cold).toBeGreaterThan(0.9);
  street.reset();
  pass(street, 4);
  expect(street.world.weather.cold).toBeLessThan(0.1);
  expect(street.world.toys.sun.qualities.size).toBe(0);
});
