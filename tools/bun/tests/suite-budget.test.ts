import { expect, test } from "vitest";
import { judgeRun } from "../suite-budget.ts";

const budgetMs = 5_000;

test("a passing run over the budget fails and names the measured time and the budget", () => {
  const verdict = judgeRun({ exitCode: 0, output: summary("5.78s"), budgetMs });

  expect(verdict.exitCode).toBe(1);
  expect(verdict.message).toContain("bun test took 5.78s, over its 5.00s budget");
});

test.each(["4.19s", "5.00s", "892.00ms"])("a passing run of %s stays green", (total) => {
  expect(judgeRun({ exitCode: 0, output: summary(total), budgetMs })).toEqual({ exitCode: 0 });
});

test("the total is read from coloured output", () => {
  const output = `\u001B[0mRan 497 tests across 48 files. \u001B[2m[\u001B[1m5.78s\u001B[0m\u001B[2m]\u001B[0m\n`;

  expect(judgeRun({ exitCode: 0, output, budgetMs }).exitCode).toBe(1);
});

test("a slow test does not count as the total", () => {
  const output = `(pass) draws the icons [6000.00ms]\n${summary("4.10s")}`;

  expect(judgeRun({ exitCode: 0, output, budgetMs })).toEqual({ exitCode: 0 });
});

test("a failing run keeps its own exit code, over the budget or not", () => {
  expect(judgeRun({ exitCode: 3, output: summary("1.20s"), budgetMs })).toEqual({ exitCode: 3 });
  const slow = judgeRun({ exitCode: 3, output: summary("5.78s"), budgetMs });
  expect(slow.exitCode).toBe(3);
  expect(slow.message).toContain("5.78s");
});

test("a passing run that reports no total fails, so the budget cannot switch itself off", () => {
  const verdict = judgeRun({ exitCode: 0, output: "all good\n", budgetMs });

  expect(verdict.exitCode).toBe(1);
  expect(verdict.message).toContain("reported no total time");
});

function summary(total: string): string {
  return ` 497 pass\n 0 fail\nRan 497 tests across 48 files. [${total}]\n`;
}
