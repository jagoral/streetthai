import { formsOf, smallWords, wordsOf } from "./matching.ts";

/** Whether the text asks for prices or numbers, which "Listen to prices" trains. */
export function asksForPrices(text: string): boolean {
  const meant = wordsOf(text).filter((word) => !smallWords.has(word));
  return (
    meant.length > 0 && meant.every((word) => formsOf(word).some((form) => ofPrices.has(form)))
  );
}

const ofPrices: ReadonlySet<string> = new Set([
  "price",
  "cost",
  "number",
  "money",
  "baht",
  "listen",
  "listening",
]);
