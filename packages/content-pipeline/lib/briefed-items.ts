import { checkDish, checkPhrase, checkPrice, checkWord, type Check } from "./check-item.ts";
import type { LibraryCard } from "./map-lines.ts";
import type { ItemKind, Manifest, ManifestItem } from "./parse/manifest.ts";
import { dishPrompt, phrasePrompt, pricePrompt, wordPrompt } from "./prompts.ts";

/** One item somebody has to write: what to ask for, and what makes an answer good enough. */
export interface BriefedItem {
  readonly id: string;
  readonly kind: ItemKind;
  readonly prompt: string;
  readonly check: (answer: string) => Check<LibraryCard>;
}

export function briefedItems({ topics }: Manifest): readonly BriefedItem[] {
  return topics.flatMap(({ items }) => items.map(briefedItem));
}

export function briefedItem(item: ManifestItem): BriefedItem {
  const { id, kind } = item;
  switch (kind) {
    case "phrase":
      return { id, kind, prompt: phrasePrompt(item), check: (text) => checkPhrase(item, text) };
    case "word":
      return { id, kind, prompt: wordPrompt(item), check: (text) => checkWord(item, text) };
    case "price":
      return { id, kind, prompt: pricePrompt(item), check: (text) => checkPrice(item, text) };
    case "dish":
      return { id, kind, prompt: dishPrompt(item), check: (text) => checkDish(item, text) };
  }
}
