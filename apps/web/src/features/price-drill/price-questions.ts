import { voices, type PriceItem, type VendorLine, type Voice } from "@streetthai/content";
import { reordered, shuffled, type Random } from "../../lib/shuffled.ts";
import type { DrillPrice } from "./bare-numbers.ts";

export interface PriceQuestion {
  id: string;
  amount: number;
  /** The voice that says `line`. */
  voice: Voice;
  line: VendorLine;
  clipUrl: string;
  /** The amounts to pick from, in the order they show. */
  options: readonly number[];
}

/** The free ch.07 §3B drill plays at most this many prices in one run. */
export const drillLength = 15;

/**
 * The questions of one price drill run in the chosen vendor voice, skipping any price without a vendor clip
 * in that voice, capped at `drillLength`. The run goes from amounts that are easy to hear to hard ones
 * (`stepOf`), and inside each step the order is another one every time. So are the wrong amounts and the
 * places of all of them, so that only the ear can tell the price and not the memory of the last run.
 */
export function priceQuestions(
  prices: readonly DrillPrice[],
  vendorVoice: Voice,
  random: Random,
): PriceQuestion[] {
  const playable = prices.filter((price) => spoken(price, vendorVoice) !== undefined);
  return withOptions(
    prices,
    inSteps(playable, random).flatMap((price) => spoken(price, vendorVoice) ?? []),
    random,
  );
}

/**
 * The same questions with voices that take turns, `first` first. A price without a clip in the voice
 * whose turn it is speaks in the other one.
 */
export function questionsInTurns(
  prices: readonly DrillPrice[],
  first: Voice,
  random: Random,
): PriceQuestion[] {
  const playable = prices.filter((price) =>
    voices.some((voice) => spoken(price, voice) !== undefined),
  );
  return withOptions(
    prices,
    inSteps(playable, random).flatMap((price, index) => {
      const turn = index % 2 === 0 ? first : otherVoice[first];
      return spoken(price, turn) ?? spoken(price, otherVoice[turn]) ?? [];
    }),
    random,
  );
}

/**
 * The same questions in another order. The wrong amounts are other prices that are asked again, as far as there
 * are enough, because the results have just listed them all and a Learner may remember that list.
 */
export function askedAnew(
  prices: readonly PriceItem[],
  questions: readonly PriceQuestion[],
  random: Random,
): PriceQuestion[] {
  const amounts = amountsOf(prices);
  const listed = questions.map(({ amount }) => amount);
  return reordered(questions, random).map((question) => ({
    ...question,
    options: optionsFor({ amounts, amount: question.amount, listed, random }),
  }));
}

/** The same question in the other voice, or as it was when that voice has no clip. */
export function inOtherVoice(prices: readonly PriceItem[], question: PriceQuestion): PriceQuestion {
  const price = prices.find(({ id }) => id === question.id);
  return { ...question, ...(price && spoken(price, otherVoice[question.voice])) };
}

/**
 * Whether a vendor who says one of the amounts can be understood as the other, because the last word of a
 * price is often dropped: "hundred five" is 105 or 150, and "thousand two" 1,002 or 1,200. Two such amounts
 * never stand side by side.
 */
export function canBeConfused(one: number, other: number): boolean {
  const [low, high] = one < other ? [one, other] : [other, one];
  const unit = 10 ** (lengthOf(low) - 1);
  const rest = low % unit;
  return unit >= 100 && rest > 0 && rest < 10 && high === low - rest + (rest * unit) / 10;
}

type SpokenPrice = Omit<PriceQuestion, "options">;

const otherVoice = { female: "male", male: "female" } as const satisfies Record<Voice, Voice>;

function spoken({ id, amount, lines }: PriceItem, voice: Voice): SpokenPrice | undefined {
  const line = lines[voice];
  return line?.clip && { id, amount, voice, line, clipUrl: line.clip.url };
}

/**
 * At most `drillLength` of the prices, step by step, and inside each step in a new order. When there are more,
 * the ones that a run opens with are never among those left out: the bare numbers, then the same amounts
 * inside a sentence, and the ones that Numbers has taught.
 */
function inSteps(prices: readonly DrillPrice[], random: Random): readonly DrillPrice[] {
  const bare = new Set(prices.flatMap(({ amount, isBare }) => (isBare ? [amount] : [])));
  const placeOf = ({ amount, isBare }: DrillPrice) => {
    if (isBare) return amount - bareFirst;
    return bare.has(amount) ? -1 : stepOf(amount);
  };
  return shuffled(prices, random)
    .toSorted((one, other) => Number(placeOf(one) > 0) - Number(placeOf(other) > 0))
    .slice(0, drillLength)
    .toSorted((one, other) => placeOf(one) - placeOf(other));
}

/** Puts the bare numbers before every other step, the smallest first. */
const bareFirst = 1000;

/**
 * How much an amount asks of somebody who has only heard the single words of the Word Set Numbers: first those
 * with a word of their own there, then tens, then teens, then the other amounts of two digits, and longer
 * ones by their length. 11, 21 and 31 are not among the easy ones, because their "one" sounds different.
 */
function stepOf(amount: number): number {
  if (isTaught(amount)) return 0;
  if (amount >= 100) return lengthOf(amount) + 1;
  if (amount % 10 === 0) return 1;
  return amount > 11 && amount < 20 ? 2 : 3;
}

function isTaught(amount: number): boolean {
  return amount <= 10 || amount === 20;
}

function withOptions(
  prices: readonly PriceItem[],
  playable: readonly SpokenPrice[],
  random: Random,
): PriceQuestion[] {
  const amounts = amountsOf(prices);
  return playable.map((question) => ({
    ...question,
    options: optionsFor({ amounts, amount: question.amount, listed: [], random }),
  }));
}

function amountsOf(prices: readonly PriceItem[]): readonly number[] {
  return [...new Set(prices.map(({ amount }) => amount))];
}

interface OptionsFor {
  readonly amounts: readonly number[];
  readonly amount: number;
  /** The amounts that a Learner may expect, because the results just listed them. */
  readonly listed: readonly number[];
  readonly random: Random;
}

/**
 * The right amount and up to three others. The one that sounds nearly the same always stands beside it. The
 * others are as long as it, but for one beside a long amount, because there are few of those.
 */
function optionsFor({ amounts, amount, listed, random }: OptionsFor): number[] {
  const others = shuffled(amounts, random);
  const isAlike = (other: number) => lengthOf(other) === lengthOf(amount);
  const alike = others.filter(isAlike);
  const expected = shuffled(listed, random).toSorted(
    (one, other) => Number(isAlike(other)) - Number(isAlike(one)),
  );
  const twin = others.filter((other) => isTurnedAround(amount, other));
  const near = filledUp(filledUp([amount], twin, 2), expected, 4);
  const calm = isTaught(amount)
    ? alike.filter((other) => !alike.some((one) => isTurnedAround(other, one) && one > other))
    : alike;
  return shuffled(filledUp(filledUp(near, calm, amount < 100 ? 4 : 3), others, 4), random);
}

/** Whether two amounts say the same two words in the other order, as "ten, four" and "four, ten" do. */
function isTurnedAround(one: number, other: number): boolean {
  const [low, high] = one < other ? [one, other] : [other, one];
  return low > 10 && low < 20 && high === (low - 10) * 10;
}

/** `options` with more amounts `from` a list, up to `count`, and no two that can be mixed up. */
function filledUp(options: readonly number[], from: readonly number[], count: number): number[] {
  const all = [...options];
  for (const next of from) {
    if (all.length >= count) break;
    if (all.every((one) => one !== next && !canBeConfused(one, next))) all.push(next);
  }
  return all;
}

function lengthOf(amount: number): number {
  return `${amount}`.length;
}
