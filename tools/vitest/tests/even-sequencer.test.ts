import { globSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { splitEvenly, weigh, type WeighedFile } from "../even-sequencer.ts";
import { readTimes } from "../test-times.ts";

const root = join(import.meta.dirname, "../../..");
const browserTests = globSync("{apps/*/,packages/*/,}tests/**/*.{test.tsx,browser.test.ts}", {
  cwd: root,
}).map((name) => weigh(name, statSync(join(root, name)).size));

test.each([1, 2, 3, 4, 5, 6])(
  "every browser test file runs in exactly one of %i parts",
  (count) => {
    expect(browserTests.length).toBeGreaterThan(90);
    const parts = splitEvenly(browserTests, count);
    expect(parts).toHaveLength(count);
    expect(namesOf(parts.flat())).toEqual(namesOf(browserTests));
  },
);

test("each part starts with its longest file, so that none of them runs alone at the end", () => {
  for (const part of splitEvenly(browserTests, 6)) {
    const seconds = part.map((file) => file.seconds);
    expect(seconds).toEqual(seconds.toSorted((one, other) => other - one));
  }
});

test("two machines that list the files in another order split them in the same way", () => {
  expect(splitEvenly(browserTests.toReversed(), 2)).toEqual(splitEvenly(browserTests, 2));
});

test("a file without a measured time is weighed by its size and runs in one part", () => {
  const times = { "known.test.tsx": 4 };
  const files = [
    weigh("known.test.tsx", 100, times),
    weigh("new.test.tsx", 5_000, times),
    weigh("empty.test.tsx", 0, times),
  ];
  expect(files.map(({ seconds }) => seconds)).toEqual([4, 2, 0]);
  expect(splitEvenly(files, 2).map(namesOf)).toEqual([
    ["known.test.tsx"],
    ["empty.test.tsx", "new.test.tsx"],
  ]);
});

test("the times come from the log of a run, without the times of single tests", () => {
  const log = [
    "12:00Z  \u001B[32m✓\u001B[39m  browser (chromium)  apps/web/tests/b.test.tsx (34 tests) 5431ms",
    "12:00Z    ✓ the whole way through: ten lines 1679ms",
    "12:00Z  ✓ |browser (chromium)| apps/web/tests/a.test.tsx (1 test) 49ms",
  ].join("\n");
  expect(readTimes(log)).toEqual({
    "apps/web/tests/a.test.tsx": 0,
    "apps/web/tests/b.test.tsx": 5.4,
  });
});

test("from the logs of several runs each file gets the middle one of its times", () => {
  const logs = [9100, 5000, 5400].map(
    (ms) =>
      `12:00Z  ^[[32m✓^[[39m  browser (chromium)  tests/a.test.tsx (3 tests)^[[33m ${ms}^[[2mms`,
  );
  expect(readTimes(logs.join("\n"))).toEqual({ "tests/a.test.tsx": 5.4 });
});

function namesOf(files: readonly WeighedFile[]): readonly string[] {
  return files.map(({ name }) => name).toSorted();
}
