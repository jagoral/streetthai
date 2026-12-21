import type { PriceItem, VendorLine, Voice } from "@streetthai/content";

export interface PriceQuestion {
  id: string;
  amount: number;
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
  const amounts = [...new Set(prices.map(({ amount }) => amount))].toSorted((a, b) => a - b);
  const playable = prices.flatMap(({ id, amount, lines }) => {
    const line = lines[vendorVoice];
    return line?.clip === undefined ? [] : [{ id, amount, line, clipUrl: line.clip.url }];
  });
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
