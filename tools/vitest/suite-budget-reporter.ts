import type { Reporter } from "vitest/node";
import { overBudgetMessage } from "../over-budget-message.ts";

export interface SuiteBudgetOptions {
  budgetMs: number;
  /** The budget of one part, when `--shard` splits the suite over several machines. */
  shardBudgetMs: number;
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
  readonly shardBudgetMs: number;

  constructor({
    budgetMs,
    shardBudgetMs,
    now = () => performance.now(),
    fail = failRun,
  }: SuiteBudgetOptions) {
    this.budgetMs = budgetMs;
    this.shardBudgetMs = shardBudgetMs;
    this.#now = now;
    this.#fail = fail;
  }

  onInit({ config }: BudgetedRun): void {
    this.#shard = config.shard;
  }

  onTestRunStart(specifications: readonly BudgetedSpecification[]): void {
    const isBrowserSuite = specifications.every(({ project }) => project.isBrowserEnabled());
    this.#startedAt = isBrowserSuite ? this.#now() : undefined;
  }

  onTestRunEnd(): void {
    if (this.#startedAt === undefined) return;
    const measuredMs = this.#now() - this.#startedAt;
    const shard = this.#shard;
    const budgetMs = shard ? this.shardBudgetMs : this.budgetMs;
    if (measuredMs <= budgetMs) return;
    const part = shard ? `Part ${shard.index} of ${shard.count} of the` : "The";
    this.#fail(overBudgetMessage({ suite: `${part} Vitest browser suite`, measuredMs, budgetMs }));
  }

  readonly #now: () => number;
  readonly #fail: (message: string) => void;
  #startedAt: number | undefined;
  #shard: Shard | undefined;
}

interface BudgetedRun {
  readonly config: { readonly shard?: Shard };
}

interface Shard {
  readonly index: number;
  readonly count: number;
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
