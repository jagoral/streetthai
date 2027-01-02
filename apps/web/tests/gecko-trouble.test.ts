import { expect, test } from "vitest";
import { lengthOf, troubleAt, type Trouble } from "../src/features/acts/gecko-trouble.ts";

const troubles: readonly Trouble[] = ["empty-bag", "moth-in-bag"];

const momentsOf = (trouble: Trouble) =>
  Array.from({ length: lengthOf[trouble] / 10 + 1 }, (_, i) => troubleAt(trouble, i * 10));

test.each(troubles)(
  "%s ends as it began, so the picture after it is the one that is drawn",
  (it) => {
    const [first, last] = [troubleAt(it, 0), troubleAt(it, lengthOf[it])];
    expect(Math.abs(last.bag)).toBeLessThan(0.1);
    expect({ ...last, bag: 0 }).toEqual({ ...first, bag: 0 });
  },
);

test.each(troubles)("nothing of %s jumps from one moment to the next", (trouble) => {
  const moments = momentsOf(trouble);
  const steps = moments.slice(1).map((now, i) => {
    const before = moments[i] ?? now;
    return Math.max(
      Math.abs(now.sway - before.sway) * 10,
      Math.abs(now.nod - before.nod),
      Math.abs(now.bag - before.bag),
      Math.abs(now.moth - before.moth) * 10,
    );
  });
  expect(Math.max(...steps)).toBeLessThan(5);
});

test.each(troubles)("in %s he never looks up at the Learner, only back at his tail", (trouble) => {
  for (const { look } of momentsOf(trouble)) {
    expect(look[0]).toBeLessThanOrEqual(0);
    expect(look[1]).toBeGreaterThanOrEqual(0);
  }
});

test("he looks at the bag before he shakes it, and the shake is over before he looks away", () => {
  expect(troubleAt("empty-bag", 700)).toMatchObject({ look: [-6, 3.5], sway: 0, bag: 0 });
  expect(troubleAt("empty-bag", 1700)).toMatchObject({ look: [-6, 3.5], sway: 0 });
});

test("the moth is out only while he is awake", () => {
  const outside = momentsOf("moth-in-bag").filter(({ moth }) => moth > 0);
  expect(outside.length).toBeGreaterThan(100);
  expect(new Set(outside.map(({ mood }) => mood))).toEqual(new Set(["asks"]));
});
