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
import { missedPrices, type MissedPrice, type PriceRound } from "./price-run.ts";

/**
 * One run through the price drill on a phone. The voices take turns, and after the results the missed
 * prices can be asked again.
 */
export interface PriceTurns {
  /** Every price of the run, without the skipped ones, each in the voice it was asked in last. */
  readonly questions: readonly PriceQuestion[];
  /** What was picked last for each price, by its id. */
  readonly lastPicks: ReadonlyMap<string, number>;
  /** The prices asked now: all of them, or the missed ones again. */
  readonly round: PriceRound;
}

export interface PriceScore {
  readonly heard: number;
  readonly of: number;
}

export function startTurns(prices: readonly DrillPrice[], random: Random): PriceTurns {
  const questions = questionsInTurns(prices, "female", random);
  return { questions, lastPicks: new Map(), round: { questions, index: 0, picks: [] } };
}

export function answerPrice(turns: PriceTurns, amount: number): PriceTurns {
  const { lastPicks, round } = turns;
  const question = round.questions[round.index];
  if (question === undefined) return turns;
  return {
    ...turns,
    lastPicks: new Map(lastPicks).set(question.id, amount),
    round: { ...round, picks: [...round.picks, amount] },
  };
}

export function nextPrice({ round, ...turns }: PriceTurns): PriceTurns {
  return { ...turns, round: { ...round, index: round.index + 1 } };
}

/** Leaves the open price out of the count. A price that was missed before stays missed. */
export function skipPrice({ questions, lastPicks, round }: PriceTurns): PriceTurns {
  const skipped = round.questions[round.index]?.id;
  return {
    lastPicks,
    questions: questions.filter(({ id }) => id !== skipped || lastPicks.has(id)),
    round: { ...round, questions: round.questions.filter(({ id }) => id !== skipped) },
  };
}

/** The run as far as it was answered, for the result of a Learner who stops before its end. */
export function answeredTurns({ questions, lastPicks, round }: PriceTurns): PriceTurns {
  const { length } = round.picks;
  return {
    lastPicks,
    questions: questions.filter(({ id }) => lastPicks.has(id)),
    round: { ...round, questions: round.questions.slice(0, length), index: length },
  };
}

/** Asks only the missed prices again, each in the other voice, in another order and beside other amounts. */
export function retryMissed(
  turns: PriceTurns,
  prices: readonly PriceItem[],
  random: Random,
): PriceTurns {
  const missed = new Set(stillMissed(turns).map(({ question }) => question.id));
  const inLastOrder = turns.round.questions.filter(({ id }) => missed.has(id));
  const inLastRound = new Set(inLastOrder.map(({ id }) => id));
  const skipped = turns.questions.filter(({ id }) => missed.has(id) && !inLastRound.has(id));
  const again = askedAnew(prices, [...inLastOrder, ...skipped], random).map((question) =>
    inOtherVoice(prices, question),
  );
  return {
    ...turns,
    questions: turns.questions.map(
      (question) => again.find(({ id }) => id === question.id) ?? question,
    ),
    round: { questions: again, index: 0, picks: [] },
  };
}

/** The prices of the whole run that were not heard right yet, with their places in it. */
export function stillMissed({ questions, lastPicks }: PriceTurns): readonly MissedPrice[] {
  return questions.flatMap((question, index) => {
    const picked = lastPicks.get(question.id);
    return picked === undefined || picked === question.amount ? [] : [{ index, question, picked }];
  });
}

/** The count of the last round, or of the whole run when every price of that round was skipped. */
export function scoreOf(turns: PriceTurns): PriceScore {
  const { questions, round } = turns;
  const [of, missed] =
    round.questions.length > 0
      ? [round.questions.length, missedPrices(round).length]
      : [questions.length, stillMissed(turns).length];
  return { heard: of - missed, of };
}

/** Keeps an unfinished run for this visit. A finished one is forgotten, so the next starts at 1. */
export function keepTurns(memory: StageMemory, turns: PriceTurns): void {
  if (turns.round.index < turns.round.questions.length) {
    keptRuns.set(memory, turns);
    return;
  }
  keptRuns.delete(memory);
  noteRunEnd(memory, stillMissed(turns));
}

/** The unfinished run of this visit, unless one of its prices is not among `prices` any more. */
export function keptTurns(
  memory: StageMemory,
  prices: readonly PriceItem[],
): PriceTurns | undefined {
  const ids = new Set(prices.map(({ id }) => id));
  const kept = keptRuns.get(memory);
  return kept?.questions.every(({ id }) => ids.has(id)) === true ? kept : undefined;
}

const keptRuns = new WeakMap<StageMemory, PriceTurns>();
