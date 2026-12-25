import { expect, test } from "vitest";
import { SuiteBudgetReporter } from "../suite-budget-reporter.ts";

const browser = { project: { isBrowserEnabled: () => true } };
const node = { project: { isBrowserEnabled: () => false } };

test("a browser run over the budget fails and names the measured time and the budget", () => {
  expect(failuresOf({ specifications: [browser, browser], tookMs: 43_990 })).toEqual([
    expect.stringContaining("The Vitest browser suite took 43.99s, over its 40.00s budget"),
  ]);
});

test.each([35_180, 40_000])("a browser run of %s ms stays green", (tookMs) => {
  expect(failuresOf({ specifications: [browser], tookMs })).toEqual([]);
});

test("one part of a split browser run has its own, smaller budget", () => {
  const shard = { index: 2, count: 2 };
  expect(failuresOf({ specifications: [browser], tookMs: 25_010, shard })).toEqual([
    expect.stringContaining(
      "Part 2 of 2 of the Vitest browser suite took 25.01s, over its 25.00s budget",
    ),
  ]);
  expect(failuresOf({ specifications: [browser], tookMs: 25_000, shard })).toEqual([]);
});

test("a run with tests of another project has no budget", () => {
  expect(failuresOf({ specifications: [node], tookMs: 43_990 })).toEqual([]);
  expect(failuresOf({ specifications: [browser, node], tookMs: 43_990 })).toEqual([]);
});

interface Run {
  specifications: (typeof browser)[];
  tookMs: number;
  shard?: { index: number; count: number };
}

function failuresOf({ specifications, tookMs, shard }: Run): string[] {
  const failures: string[] = [];
  let now = 1_000;
  const reporter = new SuiteBudgetReporter({
    budgetMs: 40_000,
    shardBudgetMs: 25_000,
    now: () => now,
    fail: (message) => failures.push(message),
  });
  reporter.onInit({ config: shard ? { shard } : {} });
  reporter.onTestRunStart(specifications);
  now += tookMs;
  reporter.onTestRunEnd();
  return failures;
}
