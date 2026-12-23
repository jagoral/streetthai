import { expect, test } from "vitest";
import { SuiteBudgetReporter } from "../suite-budget-reporter.ts";

const browser = { project: { isBrowserEnabled: () => true } };
const node = { project: { isBrowserEnabled: () => false } };

test("a browser run over the budget fails and names the measured time and the budget", () => {
  expect(failuresOf({ specifications: [browser, browser], tookMs: 35_180 })).toEqual([
    expect.stringContaining("The Vitest browser suite took 35.18s, over its 30.00s budget"),
  ]);
});

test.each([21_500, 30_000])("a browser run of %s ms stays green", (tookMs) => {
  expect(failuresOf({ specifications: [browser], tookMs })).toEqual([]);
});

test("a run with tests of another project has no budget", () => {
  expect(failuresOf({ specifications: [node], tookMs: 35_180 })).toEqual([]);
  expect(failuresOf({ specifications: [browser, node], tookMs: 35_180 })).toEqual([]);
});

interface Run {
  specifications: (typeof browser)[];
  tookMs: number;
}

function failuresOf({ specifications, tookMs }: Run): string[] {
  const failures: string[] = [];
  let now = 1_000;
  const reporter = new SuiteBudgetReporter({
    budgetMs: 30_000,
    now: () => now,
    fail: (message) => failures.push(message),
  });
  reporter.onTestRunStart(specifications);
  now += tookMs;
  reporter.onTestRunEnd();
  return failures;
}
