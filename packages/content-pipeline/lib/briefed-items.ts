import type { Dish, PhraseCard, PriceItem } from "@streetthai/content";
import type { PackBriefs } from "./briefs.ts";
import { checkDish, checkPhrase, checkPrice, priceId, type Check } from "./check-item.ts";
import type { ItemKind } from "./parse/generated.ts";
import { dishPrompt, phrasePrompt, pricePrompt } from "./prompts.ts";

export type LibraryCard = PhraseCard | PriceItem | Dish;

/** One item somebody has to write: what to ask for, and what makes an answer good enough. */
export interface BriefedItem {
  readonly id: string;
  readonly kind: ItemKind;
  readonly prompt: string;
  readonly check: (answer: string) => Check<LibraryCard>;
}

export function briefedItems(briefs: PackBriefs): readonly BriefedItem[] {
  return [
    ...briefs.phrases.map((brief) => ({
      id: brief.id,
      kind: "phrase" as const,
      prompt: phrasePrompt(brief),
      check: (answer: string) => checkPhrase(brief, answer),
    })),
    ...briefs.prices.map((brief) => ({
      id: priceId(brief),
      kind: "price" as const,
      prompt: pricePrompt(brief),
      check: (answer: string) => checkPrice(brief, answer),
    })),
    ...briefs.dishes.map((brief) => ({
      id: brief.slug,
      kind: "dish" as const,
      prompt: dishPrompt(brief),
      check: (answer: string) => checkDish(brief, answer),
    })),
  ];
}
