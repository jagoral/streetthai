import type { DishSentence } from "@streetthai/content";
import { meantWords } from "../phrases/word-meanings.ts";

/** "one plate" or "five sticks", which every order says before the polite word, in either order. */
export function amountOf(order: DishSentence): string | undefined {
  const words = meantWords(order).map(({ meaning }) => meaning);
  const last = words.slice(-3, -1);
  const count = last.find((word) => counts.has(word));
  const unit = last.find((word) => !counts.has(word));
  if (count === undefined || unit === undefined) return undefined;
  return `${count} ${unit}${count === "one" ? "" : "s"}`;
}

const counts: ReadonlySet<string> = new Set(["one", "two", "three", "four", "five"]);
