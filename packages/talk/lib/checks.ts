import type {
  Beat,
  Check,
  CheckState,
  Help,
  Minutes,
  PlannedServed,
  RightLines,
  Shown,
  Told,
  Turned,
} from "./visit.ts";
import type { LineId } from "./lines.ts";
import type { ClipLength, KnownLine } from "./world.ts";
import type { CheckResult } from "@streetthai/progress";

export interface LineToChoose {
  readonly line: LineId;
  readonly does: "take-line" | "take-other";
}

export function canBeBelieved({ steps }: Pick<KnownLine, "steps">): boolean {
  return steps <= 3;
}

export function isBelievedAgain(returns: number): boolean {
  return returns % 2 === 0;
}

export function leastTimeOf({ ms, syllables }: ClipLength): number {
  return syllables === 1 ? 150 : ms / 2;
}

export const beliefsIn = { 1: 1, 3: 2, 6: 3 } as const satisfies Record<Minutes, number>;

export const chanceOfRight = 1 / 3;

export function newLineState(check: Check, turned: Turned): CheckState {
  return { ...stateOf({ ...check, belief: null }, []), isNew: true, turned };
}

export function startCheck(check: Check, told: readonly Told[]): Shown {
  return { kind: "speak", state: stateOf(check, told), isSecondTry: false };
}

export function helpAfter({ check, help }: CheckState): Help {
  return check.showsMeaning || help === "meaning" ? "whole" : "meaning";
}

export function canLetPass({ check: { belief }, hasNodded }: CheckState): boolean {
  return belief !== null && !(belief.tellsAfterAll && hasNodded);
}

export function linesToTake({ check, help }: CheckState): RightLines | null {
  return help === "meaning" ? check.either : null;
}

export function linesToChoose({ check, help }: CheckState): readonly LineToChoose[] | null {
  if (check.other === undefined || check.either !== null) return null;
  if (help === "whole" || help === "read") return null;
  const own = { line: check.line, does: "take-line" } as const;
  const other = { line: check.other.line, does: "take-other" } as const;
  return check.other.isFirst ? [other, own] : [own, other];
}

export function afterTurn(state: CheckState, turned: Turned): CheckState {
  return { ...state, turned, hasNodded: state.hasNodded || turned === "nodded" };
}

export function servedAfter({ check: { belief }, turned }: CheckState): PlannedServed | null {
  if (belief === null || !belief.isNear || belief.isRight) return null;
  return turned === "nodded" ? belief.nodded : belief.spoke;
}

export function resultOf(state: CheckState, isSilent: boolean): CheckResult {
  const { check, turned, help, missedWord, hasNodded, isNew } = state;
  if (isNew) return turned === "said" ? "unsure" : "unsaid";
  const hadMeaning = help === "meaning";
  const hadRead = help === "read";
  const missed = missedWord !== null;
  if (help === "whole" || (hadMeaning && missed) || state.tookOther) return "failed";
  if (turned === "nodded") {
    if (check.belief?.isRight !== true) return "failed";
    if (!isSilent) return "unsaid";
    return hadMeaning || hadRead ? "unsure" : "passed";
  }
  if (turned === "unsaid") return "unsaid";
  return hadMeaning || hadRead || missed || hasNodded ? "unsure" : "passed";
}

export function wentWell(state: CheckState): boolean {
  const { turned, help, missedWord, hasNodded, isNew, check, tookOther } = state;
  if (tookOther || isNew || help !== "none" || missedWord !== null) return false;
  if (turned === "nodded") return check.belief?.isRight === true;
  return turned === "said" && !hasNodded;
}

export function isPair({ check: { belief }, turned }: CheckState): boolean {
  return belief !== null && belief.isNear && !belief.isRight && turned !== "unsaid";
}

export function asksForMissed(state: CheckState, beat: Beat): boolean {
  if (beat === "big-talk" || state.turned !== "said" || isPair(state)) return false;
  return state.check.steps < 2 || !wentWell(state);
}

function stateOf(check: Check, told: readonly Told[]): CheckState {
  return {
    check,
    told,
    isNew: false,
    turned: "not-yet",
    help: "none",
    missedWord: null,
    hasNodded: false,
  };
}
