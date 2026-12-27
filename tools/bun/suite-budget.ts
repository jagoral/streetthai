import { spawn } from "node:child_process";
import { stripVTControlCharacters } from "node:util";
import { overBudgetMessage } from "../over-budget-message.ts";

export interface FinishedRun {
  exitCode: number;
  /** Everything `bun test` wrote to stderr, where it prints its results. */
  output: string;
  budgetMs: number;
}

export interface Verdict {
  exitCode: number;
  message?: string;
}

/** Fails a passing `bun test` run whose own reported total is over the budget. */
export function judgeRun({ exitCode, output, budgetMs }: FinishedRun): Verdict {
  const measuredMs = reportedTotalMs(output);
  if (measuredMs === undefined) {
    if (exitCode !== 0) return { exitCode };
    return {
      exitCode: 1,
      message: "bun test reported no total time, so its suite budget could not be checked.",
    };
  }
  if (measuredMs <= budgetMs) return { exitCode };
  return {
    exitCode: exitCode === 0 ? 1 : exitCode,
    message: overBudgetMessage({ suite: "bun test", measuredMs, budgetMs }),
  };
}

/**
 * How `bun test` runs the suite: in one process for each of the four cores of a CI machine, because alone it uses
 * one. The files of a process share their modules, as all files do without `--parallel`, so that each process
 * reads the library once. A fresh start for every file costs as much as the cores bring. The slowest files start
 * first, so that no process works on a long one alone at the end. `test-times.json` says which they are. A file
 * that is missing there still runs, and old times only make the end less even. To measure them again:
 * `bun run test:bun --update-timings`.
 */
export function bunTestArgs(args: readonly string[]): readonly string[] {
  return ["test", "--parallel=4", "--no-isolate", `--timings=${testTimes}`, ...args];
}

const testTimes = "tools/bun/test-times.json";
const suiteBudgetMs = 15_000;
const totalLine = /^Ran \d+ tests? across \d+ files?\. \[([\d.]+)(ms|s)\]$/m;

if (import.meta.main) {
  const { exitCode, message } = judgeRun({
    ...(await runBunTest(process.argv.slice(2))),
    budgetMs: suiteBudgetMs,
  });
  if (message !== undefined) console.error(`\n${message}`);
  process.exitCode = exitCode;
}

function reportedTotalMs(output: string): number | undefined {
  const [, amount, unit] = totalLine.exec(stripVTControlCharacters(output)) ?? [];
  if (amount === undefined) return undefined;
  return Number(amount) * (unit === "s" ? 1000 : 1);
}

function runBunTest(args: readonly string[]): Promise<Omit<FinishedRun, "budgetMs">> {
  const child = spawn(process.execPath, bunTestArgs(args), {
    stdio: ["inherit", "inherit", "pipe"],
    env: process.stderr.isTTY ? { FORCE_COLOR: "1", ...process.env } : process.env,
  });
  let output = "";
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
    output += chunk;
    process.stderr.write(chunk);
  });
  return new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => resolve({ exitCode: code ?? 1, output }));
  });
}
