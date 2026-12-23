import type { Reporter } from "vitest/node";
import { overBudgetMessage } from "../over-budget-message.ts";

export interface SuiteBudgetOptions {
  budgetMs: number;
  now?: () => number;
  /** Fails the run with a message. Prints it and sets the exit code by default. */
  fail?: (message: string) => void;
}

/**
 * Fails a run of the Vitest browser suite that is over its budget. The time runs from the start to
 * the end of the test run, as in the `Duration` line that Vitest prints. A run that includes
 * another project is not the browser suite, so it has no budget.
 */
export class SuiteBudgetReporter implements Reporter {
  readonly budgetMs: number;

  constructor({ budgetMs, now = () => performance.now(), fail = failRun }: SuiteBudgetOptions) {
    this.budgetMs = budgetMs;
    this.#now = now;
    this.#fail = fail;
  }

  onTestRunStart(specifications: readonly BudgetedSpecification[]): void {
    const isBrowserSuite = specifications.every(({ project }) => project.isBrowserEnabled());
    this.#startedAt = isBrowserSuite ? this.#now() : undefined;
  }

  onTestRunEnd(): void {
    if (this.#startedAt === undefined) return;
    const measuredMs = this.#now() - this.#startedAt;
    if (measuredMs <= this.budgetMs) return;
    const { budgetMs } = this;
    this.#fail(overBudgetMessage({ suite: "The Vitest browser suite", measuredMs, budgetMs }));
  }

  readonly #now: () => number;
  readonly #fail: (message: string) => void;
  #startedAt: number | undefined;
}

interface BudgetedSpecification {
  readonly project: BudgetedProject;
}

interface BudgetedProject {
  isBrowserEnabled(): boolean;
}

function failRun(message: string): void {
  console.error(`\n${message}\n`);
  process.exitCode = 1;
}
