import type { ContentCatalog, PriceItem } from "@streetthai/content";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { PriceQuestion } from "./price-questions.ts";
import type { MissedPrice } from "./price-run.ts";

/** A price of the exercise: a vendor's sentence, or only the number as its Word Set says it. */
export interface DrillPrice extends PriceItem {
  readonly isBare?: true;
}

/**
 * The prices, and before them the numbers that open the exercise bare: what a Learner has just heard in the
 * Word Sets, before the same amounts come inside a sentence. A number that is not there is left out.
 */
export async function drillPrices(
  content: Pick<ContentCatalog, "listPrices" | "loadWordSet">,
): Promise<readonly DrillPrice[]> {
  const [prices, ...words] = await Promise.all([
    content.listPrices(),
    ...bareNumbers.map(async ({ set, word }) =>
      (await content.loadWordSet(set))?.find(({ id }) => id === word),
    ),
  ]);
  const bare = bareNumbers.flatMap(({ amount }, index): DrillPrice[] => {
    const word = words[index];
    if (word === undefined || prices.every((price) => price.amount !== amount)) return [];
    const { id, status, lines } = word;
    return [{ id, status, amount, lines, isBare: true }];
  });
  return [...bare, ...prices];
}

/** The prices a new run asks. The bare numbers are gone once a run of this visit ended with all of them right. */
export function pricesForRun(
  memory: StageMemory,
  prices: readonly DrillPrice[],
): readonly DrillPrice[] {
  return knowsNumbers.has(memory) ? prices.filter(({ isBare }) => isBare !== true) : prices;
}

/** Whether the question at `index` is the first whole sentence of a run that began with a bare number. */
export function isFirstSentence(questions: readonly PriceQuestion[], index: number): boolean {
  const [first] = questions;
  if (first === undefined || !isBareNumber(first)) return false;
  return questions.findIndex((question) => !isBareNumber(question)) === index;
}

/** What the page says on that question, where the Learner may still wait for the number alone. */
export const nowInSentence = "Now the number is in a sentence.";

/** Notes the end of a run. */
export function noteRunEnd(memory: StageMemory, missed: readonly MissedPrice[]): void {
  if (!missed.some(({ question }) => isBareNumber(question))) knowsNumbers.add(memory);
}

function isBareNumber({ id }: PriceQuestion): boolean {
  return bareNumbers.some(({ word }) => word === id);
}

/** The only amounts below 100 that both a Word Set and a price say, but for 21, whose "one" sounds different. */
const bareNumbers = [
  { amount: 20, set: "numbers", word: "word-twenty" },
  { amount: 60, set: "building-numbers", word: "word-sixty" },
] as const;

const knowsNumbers = new WeakSet<StageMemory>();
