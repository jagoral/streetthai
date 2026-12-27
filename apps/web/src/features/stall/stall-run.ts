import type { ConversationCard } from "@streetthai/content";
import type { StallCount } from "./stall-frame.tsx";
import {
  isSaidAtOnce,
  isTriedFromMemory,
  turnAt,
  type StallAnswer,
  type StallPlan,
  type StallStep,
  type StallStory,
  type StallTurn,
  type StallWay,
} from "./stall-plan.ts";

/**
 * `prices`: the three prices before the first talk. `find`: the Learner finds or decides what they say. `say`: they
 * say it. `listen`: the seller says something that the Learner has to understand. `reply`: an answer of the seller
 * that nothing follows at once. `paid`: the end.
 */
export type StallPage = "prices" | "find" | "say" | "listen" | "reply" | "paid";

export interface StallRun {
  readonly page: StallPage;
  readonly step: StallStep;
  /** Counts the pages, so that each one opens anew. */
  readonly opened: number;
  readonly story: StallStory;
  /** Whether the Learner says the line from memory before the choices show. */
  readonly isFromMemory: boolean;
  /** The ids of the wrong choices of this step. */
  readonly ruledOut: readonly string[];
  /** The line that the Learner found for this step. */
  readonly way: StallWay | undefined;
  /** What the Learner has to understand on the page `listen`. */
  readonly listensTo: StallAnswer | undefined;
  /** What the seller said last, with what the Learner picked for it. */
  readonly heard: StallHeard | undefined;
  /** The lines that the Learner said, in their order. */
  readonly said: readonly ConversationCard[];
  /** How many answers the Learner picked something for. */
  readonly asked: number;
  /** How many of them were right. */
  readonly understood: number;
}

export interface StallHeard extends StallAnswer {
  /** `undefined` when the answer asked for nothing, or did not play. */
  readonly picked: string | undefined;
}

export type StallEvent =
  | { readonly type: "went-to-stall" }
  | { readonly type: "showed-choices" }
  /** The Learner said the line from memory and has nothing to find. */
  | { readonly type: "recalled" }
  | { readonly type: "chose-line"; readonly id: string }
  | { readonly type: "said-line" }
  | { readonly type: "picked"; readonly option: string }
  /** The answer could not play, so the talk goes on without a pick. */
  | { readonly type: "skipped" }
  | { readonly type: "went-on" };

export function startStall(plan: StallPlan): StallRun {
  return {
    page: plan.isFirst ? "prices" : "find",
    step: "order",
    opened: 0,
    story: {},
    isFromMemory: isTriedFromMemory(plan, turnAt(plan, "order", {})),
    ruledOut: [],
    way: undefined,
    listensTo: undefined,
    heard: undefined,
    said: [],
    asked: 0,
    understood: 0,
  };
}

export function turnOf(plan: StallPlan, { step, story }: StallRun): StallTurn {
  return turnAt(plan, step, story);
}

/** How many lines the talk has, as short as it can still be. A decision can make it longer. */
export function linesIn(plan: StallPlan, run: StallRun): number {
  const isSaid = run.way !== undefined && run.said.includes(run.way.own);
  let story = isSaid ? { ...run.story, ...run.way?.decides } : run.story;
  let step = isSaid ? run.way?.next : run.step;
  let left = 0;
  while (step !== undefined) {
    const way: StallWay | undefined = turnAt(plan, step, story).ways.at(-1);
    left += 1;
    story = { ...story, ...way?.decides };
    step = way?.next;
  }
  return run.said.length + left;
}

/** How far the talk is, for the dashes. */
export function countOf(plan: StallPlan, run: StallRun): StallCount {
  const total = linesIn(plan, run);
  const isAnswered = run.page === "listen" && run.way !== undefined;
  return {
    line: Math.min(run.said.length + (isAnswered ? 0 : 1), total),
    said: run.said.length,
    total,
  };
}

/** The next state of the talk. An event that does not belong to the open page changes nothing. */
export function stallRun(plan: StallPlan, run: StallRun, event: StallEvent): StallRun {
  const next = stateAfter(plan, run, event);
  return next.page === run.page && next.step === run.step
    ? next
    : { ...next, opened: run.opened + 1 };
}

function stateAfter(plan: StallPlan, run: StallRun, event: StallEvent): StallRun {
  switch (event.type) {
    case "went-to-stall":
      return run.page === "prices" ? { ...run, page: "find" } : run;
    case "showed-choices":
      return run.page === "find" ? { ...run, isFromMemory: false } : run;
    case "recalled": {
      const turn = turnOf(plan, run);
      const [way] = turn.ways;
      return run.page === "find" && isSaidAtOnce(plan, run.step, turn) && way !== undefined
        ? { ...run, isFromMemory: false, page: "say", way }
        : run;
    }
    case "chose-line": {
      if (run.page !== "find" || run.ruledOut.includes(event.id)) return run;
      const way = turnOf(plan, run).ways.find(({ own }) => own.id === event.id);
      return way === undefined
        ? { ...run, ruledOut: [...run.ruledOut, event.id] }
        : { ...run, page: "say", way };
    }
    case "said-line": {
      if (run.page !== "say" || run.way === undefined) return run;
      const { own, answer } = run.way;
      const said = { ...run, said: [...run.said, own] };
      return answer.question === undefined
        ? understood(plan, said, answer, undefined)
        : { ...said, page: "listen", listensTo: answer };
    }
    case "picked": {
      if (run.page !== "listen" || run.listensTo === undefined) return run;
      const isRight = event.option === run.listensTo.question?.right;
      return understood(
        plan,
        { ...run, asked: run.asked + 1, understood: run.understood + (isRight ? 1 : 0) },
        run.listensTo,
        event.option,
      );
    }
    case "skipped":
      return run.page === "listen" && run.listensTo !== undefined
        ? understood(plan, run, run.listensTo, undefined)
        : run;
    case "went-on": {
      if (run.page !== "reply") return run;
      const { opens } = turnOf(plan, run);
      return opens === undefined ? run : { ...run, page: "listen", listensTo: opens };
    }
  }
}

/** The words of the seller show now, and the next line of the Learner follows. */
function understood(
  plan: StallPlan,
  run: StallRun,
  answer: StallAnswer,
  picked: string | undefined,
): StallRun {
  const { way } = run;
  const heard = { ...answer, picked };
  if (way === undefined) return { ...run, page: "find", listensTo: undefined, heard };
  if (way.next === undefined) return { ...run, page: "paid", heard };
  const story = { ...run.story, ...way.decides };
  const turn = turnAt(plan, way.next, story);
  return {
    ...run,
    page: turn.opens === undefined ? "find" : "reply",
    step: way.next,
    story,
    heard,
    way: undefined,
    listensTo: undefined,
    isFromMemory: isTriedFromMemory(plan, turn),
    ruledOut: [],
  };
}
