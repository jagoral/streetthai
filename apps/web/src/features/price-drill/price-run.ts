import type { PriceItem } from "@streetthai/content";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { Random } from "../../lib/shuffled.ts";
import { noteRunEnd, type DrillPrice } from "./bare-numbers.ts";
import {
  askedAnew,
  inOtherVoice,
  questionsInTurns,
  type PriceQuestion,
} from "./price-questions.ts";

/** Prices asked one after another. */
export interface PriceRound {
  readonly questions: readonly PriceQuestion[];
  /** The open question, or the number of questions when the results show. */
  readonly index: number;
  readonly picks: readonly number[];
}

export interface MissedPrice {
  readonly index: number;
  readonly question: PriceQuestion;
  readonly picked: number;
}

/** Starts a run on a desktop. The voices take turns, as on a phone. */
export function startRun(prices: readonly DrillPrice[], random: Random): PriceRound {
  return { questions: questionsInTurns(prices, "female", random), index: 0, picks: [] };
}

export function missedPrices({ questions, picks }: PriceRound): readonly MissedPrice[] {
  return questions.flatMap((question, index) => {
    const picked = picks[index];
    return picked === undefined || picked === question.amount ? [] : [{ index, question, picked }];
  });
}

/** The run as far as it was answered, for the result of a Learner who stops before its end. */
export function answeredRun(run: PriceRound): PriceRound {
  const { length } = run.picks;
  return { ...run, questions: run.questions.slice(0, length), index: length };
}

/** Asks only the missed prices again, each in the other voice, in another order and beside other amounts. */
export function retryRun(
  run: PriceRound,
  prices: readonly PriceItem[],
  random: Random,
): PriceRound {
  const missed = missedPrices(run).map(({ question }) => question);
  return {
    questions: askedAnew(prices, missed, random).map((question) => inOtherVoice(prices, question)),
    index: 0,
    picks: [],
  };
}

/**
 * Whether closing shows a result first: some prices of the round were answered, and some were not. After the
 * last answer the round ends by itself.
 */
export function canStop({ questions, picks }: PriceRound): boolean {
  return picks.length > 0 && picks.length < questions.length;
}

/** Keeps an unfinished run for this visit. A finished one is forgotten, so the next starts at 1. */
export function keepRun(memory: StageMemory, run: PriceRound): void {
  if (run.index < run.questions.length) {
    keptRuns.set(memory, run);
    return;
  }
  keptRuns.delete(memory);
  noteRunEnd(memory, missedPrices(run));
}

export function keptRun(memory: StageMemory): PriceRound | undefined {
  return keptRuns.get(memory);
}

const keptRuns = new WeakMap<StageMemory, PriceRound>();
