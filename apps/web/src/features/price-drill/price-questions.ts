import { voices, type PriceItem, type VendorLine, type Voice } from "@streetthai/content";

export interface PriceQuestion {
  id: string;
  amount: number;
  /** The voice that says `line`. */
  voice: Voice;
  line: VendorLine;
  clipUrl: string;
  options: readonly number[];
}

/** The free ch.07 §3B drill plays at most this many prices in one run. */
export const drillLength = 15;

/**
 * The questions of one price drill run in the chosen vendor voice: the loaded prices in order,
 * skipping any without a vendor clip in that voice, capped at `drillLength`. Each question offers
 * its amount plus up to three distractors from every loaded amount, picked by question index and
 * shown in ascending order, so a run is the same every time.
 */
export function priceQuestions(prices: readonly PriceItem[], vendorVoice: Voice): PriceQuestion[] {
  return withOptions(
    prices,
    prices.flatMap((price) => spoken(price, vendorVoice) ?? []),
  );
}

/**
 * The same questions with voices that take turns, `first` first. A price without a clip in the voice
 * whose turn it is speaks in the other one.
 */
export function questionsInTurns(prices: readonly PriceItem[], first: Voice): PriceQuestion[] {
  const playable = prices.filter((price) =>
    voices.some((voice) => spoken(price, voice) !== undefined),
  );
  return withOptions(
    prices,
    playable.flatMap((price, index) => {
      const turn = index % 2 === 0 ? first : otherVoice[first];
      return spoken(price, turn) ?? spoken(price, otherVoice[turn]) ?? [];
    }),
  );
}

/** The same question in the other voice, or as it was when that voice has no clip. */
export function inOtherVoice(prices: readonly PriceItem[], question: PriceQuestion): PriceQuestion {
  const price = prices.find(({ id }) => id === question.id);
  return { ...question, ...(price && spoken(price, otherVoice[question.voice])) };
}

type SpokenPrice = Omit<PriceQuestion, "options">;

const otherVoice = { female: "male", male: "female" } as const satisfies Record<Voice, Voice>;

function spoken({ id, amount, lines }: PriceItem, voice: Voice): SpokenPrice | undefined {
  const line = lines[voice];
  return line?.clip && { id, amount, voice, line, clipUrl: line.clip.url };
}

function withOptions(
  prices: readonly PriceItem[],
  playable: readonly SpokenPrice[],
): PriceQuestion[] {
  const amounts = [...new Set(prices.map(({ amount }) => amount))].toSorted((a, b) => a - b);
  return playable
    .slice(0, drillLength)
    .map((question, index) => ({ ...question, options: options(amounts, question.amount, index) }));
}

function options(amounts: readonly number[], amount: number, index: number): number[] {
  const others = amounts.filter((other) => other !== amount);
  const distractors = others.length <= 3 ? others : rotate(others, index).slice(0, 3);
  return [amount, ...distractors].toSorted((a, b) => a - b);
}

function rotate(values: readonly number[], by: number): number[] {
  const start = by % values.length;
  return [...values.slice(start), ...values.slice(0, start)];
}
