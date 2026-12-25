import type { PriceItem, VendorLine, Voice } from "@streetthai/content";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { priceQuestions, type PriceQuestion } from "./price-questions.ts";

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

export function startRun(prices: readonly PriceItem[], voice: Voice): PriceRun {
  return { questions: priceQuestions(prices, voice), voice, index: 0, picks: [] };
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

/** Asks only the missed prices again, in the other voice. */
export function retryRun(run: PriceRun): PriceRun {
  return {
    questions: missedPrices(run).map(({ question }) => question),
    voice: run.voice === "female" ? "male" : "female",
    index: 0,
    picks: [],
  };
}

/** Keeps an unfinished run for this visit. A finished one is forgotten, so the next starts at 1. */
export function keepRun(memory: StageMemory, run: PriceRun): void {
  if (run.index < run.questions.length) keptRuns.set(memory, run);
  else keptRuns.delete(memory);
}

export function keptRun(memory: StageMemory): PriceRun | undefined {
  return keptRuns.get(memory);
}

const keptRuns = new WeakMap<StageMemory, PriceRun>();
