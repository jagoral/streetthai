import type { PriceItem, VendorLine, Voice } from "@streetthai/content";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { Random } from "../../lib/shuffled.ts";
import { noteRunEnd, type DrillPrice } from "./bare-numbers.ts";
import { askedAnew, priceQuestions, type PriceQuestion } from "./price-questions.ts";

/** Prices asked one after another. */
export interface PriceRound {
  readonly questions: readonly PriceQuestion[];
  /** The open question, or the number of questions when the results show. */
  readonly index: number;
  readonly picks: readonly number[];
}

/** One run through the price drill on a desktop. Its questions are fixed when it starts. */
export interface PriceRun extends PriceRound {
  /** The vendor voice that is chosen now. */
  readonly voice: Voice;
}

export interface MissedPrice {
  readonly index: number;
  readonly question: PriceQuestion;
  readonly picked: number;
}

export function startRun(prices: readonly DrillPrice[], voice: Voice, random: Random): PriceRun {
  return { questions: priceQuestions(prices, voice, random), voice, index: 0, picks: [] };
}

/** What the vendor says in `voice`, or in the voice the run started with when that has no clip. */
export function vendorLine(
  prices: readonly PriceItem[],
  question: PriceQuestion,
  voice: Voice,
): VendorLine {
  const line = prices.find(({ id }) => id === question.id)?.lines[voice];
  return line?.clip === undefined ? question.line : line;
}

export function missedPrices({ questions, picks }: PriceRound): readonly MissedPrice[] {
  return questions.flatMap((question, index) => {
    const picked = picks[index];
    return picked === undefined || picked === question.amount ? [] : [{ index, question, picked }];
  });
}

/** The run as far as it was answered, for the result of a Learner who stops before its end. */
export function answeredRun(run: PriceRun): PriceRun {
  const { length } = run.picks;
  return { ...run, questions: run.questions.slice(0, length), index: length };
}

/** Asks only the missed prices again, in the other voice, in another order and beside other amounts. */
export function retryRun(run: PriceRun, prices: readonly PriceItem[], random: Random): PriceRun {
  const missed = missedPrices(run).map(({ question }) => question);
  return {
    questions: askedAnew(prices, missed, random),
    voice: run.voice === "female" ? "male" : "female",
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
export function keepRun(memory: StageMemory, run: PriceRun): void {
  if (run.index < run.questions.length) {
    keptRuns.set(memory, run);
    return;
  }
  keptRuns.delete(memory);
  noteRunEnd(memory, missedPrices(run));
}

export function keptRun(memory: StageMemory): PriceRun | undefined {
  return keptRuns.get(memory);
}

const keptRuns = new WeakMap<StageMemory, PriceRun>();
