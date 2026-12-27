import type { StallPlan, StallTurn } from "./stall-plan.ts";

/**
 * `prices`: the three prices before the first talk. `find`: the Learner finds their line. `say`: they say it.
 * `listen`: the seller answers, and the answer decides something. `goodbye`: the last answer. `paid`: the end.
 */
export type StallPage = "prices" | "find" | "say" | "listen" | "goodbye" | "paid";

export interface StallRun {
  readonly page: StallPage;
  /** Which turn is open, from 0. */
  readonly at: number;
  /** Whether the Learner says the line from memory before the choices show. */
  readonly isFromMemory: boolean;
  /** The ids of the wrong choices of this turn. */
  readonly ruledOut: readonly string[];
  /** What the Learner picked for the last answer. `undefined` when it asked for nothing, or did not play. */
  readonly picked: string | undefined;
  /** How many phrases were found at the first try. */
  readonly found: number;
  /** How many answers were picked right. */
  readonly understood: number;
}

export type StallEvent =
  | { readonly type: "went-to-stall" }
  | { readonly type: "showed-choices" }
  | { readonly type: "chose-line"; readonly id: string }
  | { readonly type: "said-line" }
  | { readonly type: "picked"; readonly option: string }
  /** The answer could not play, so the talk goes on without a pick. */
  | { readonly type: "skipped" }
  | { readonly type: "heard-goodbye" };

export function startStall({ isFirst }: StallPlan): StallRun {
  return {
    page: isFirst ? "prices" : "find",
    at: 0,
    isFromMemory: !isFirst,
    ruledOut: [],
    picked: undefined,
    found: 0,
    understood: 0,
  };
}

export function turnOf({ turns }: StallPlan, { at }: Pick<StallRun, "at">): StallTurn {
  return turns[at] ?? turns[0];
}

/** The next state of the talk. An event that does not belong to the open page changes nothing. */
export function stallRun(plan: StallPlan, run: StallRun, event: StallEvent): StallRun {
  const turn = turnOf(plan, run);
  switch (event.type) {
    case "went-to-stall":
      return run.page === "prices" ? { ...run, page: "find" } : run;
    case "showed-choices":
      return run.page === "find" ? { ...run, isFromMemory: false } : run;
    case "chose-line":
      if (run.page !== "find" || run.ruledOut.includes(event.id)) return run;
      return event.id === turn.own.id
        ? { ...run, page: "say", found: run.found + (run.ruledOut.length === 0 ? 1 : 0) }
        : { ...run, ruledOut: [...run.ruledOut, event.id] };
    case "said-line":
      if (run.page !== "say") return run;
      if (turn.question !== undefined) return { ...run, page: "listen" };
      return answered(plan, run, undefined);
    case "picked":
      if (run.page !== "listen" || turn.question === undefined) return run;
      return answered(
        plan,
        { ...run, understood: run.understood + (event.option === turn.question.right ? 1 : 0) },
        event.option,
      );
    case "skipped":
      return run.page === "listen" ? answered(plan, run, undefined) : run;
    case "heard-goodbye":
      return run.page === "goodbye" ? { ...run, page: "paid" } : run;
  }
}

function answered(plan: StallPlan, run: StallRun, picked: string | undefined): StallRun {
  if (run.at === plan.turns.length - 1) return { ...run, page: "goodbye", picked };
  return {
    ...run,
    page: "find",
    at: run.at + 1,
    isFromMemory: !plan.isFirst,
    ruledOut: [],
    picked,
  };
}
