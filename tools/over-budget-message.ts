export interface SuiteTime {
  suite: string;
  measuredMs: number;
  budgetMs: number;
}

/** What a suite budget check prints when it fails the run. */
export function overBudgetMessage({ suite, measuredMs, budgetMs }: SuiteTime): string {
  return `${suite} took ${seconds(measuredMs)}, over its ${seconds(budgetMs)} budget (AGENTS.md, Layout & test routing). Find what got slower and fix it; never raise the budget.`;
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(2)}s`;
}
