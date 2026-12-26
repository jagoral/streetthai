import { globSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { splitBySize, type SizedFile } from "../size-sequencer.ts";

const root = join(import.meta.dirname, "../../..");
const browserTests = globSync("{apps/*/,packages/*/,}tests/**/*.{test.tsx,browser.test.ts}", {
  cwd: root,
}).map((name) => ({ name, size: statSync(join(root, name)).size }));

test.each([1, 2, 3])("every browser test file runs in exactly one of %i parts", (count) => {
  expect(browserTests.length).toBeGreaterThan(90);
  const parts = splitBySize(browserTests, count);
  expect(parts).toHaveLength(count);
  expect(namesOf(parts.flat())).toEqual(namesOf(browserTests));
});

test("two machines that list the files in another order split them in the same way", () => {
  expect(splitBySize(browserTests.toReversed(), 2)).toEqual(splitBySize(browserTests, 2));
});

test("no part has more than a tenth more than the other", () => {
  const [one = 0, other = 0] = splitBySize(browserTests, 2).map((part) =>
    part.reduce((sum, { size }) => sum + size, 0),
  );
  expect(Math.max(one, other) / Math.min(one, other)).toBeLessThan(1.1);
});

test("an empty file and files of the same size run too", () => {
  const files = ["a", "b", "c"].map((name) => ({ name, size: 0 }));
  expect(namesOf(splitBySize(files, 2).flat())).toEqual(["a", "b", "c"]);
});

function namesOf(files: readonly SizedFile[]): readonly string[] {
  return files.map(({ name }) => name).toSorted();
}
