import type { PhraseAccess } from "@streetthai/content";

/** What the owner asks for on one Phrase Card: the situation and English intent, with no Thai. */
export interface PhraseBrief {
  readonly id: string;
  /** Whether the phrase is free or needs the Thailand Pass, which the owner decides. */
  readonly access: PhraseAccess;
  readonly situation: string;
  readonly intent: string;
  /** Decides `kâ` or `ká` on the female line. */
  readonly sentence: "statement" | "question";
  /** How many Reply Variants the card has. */
  readonly replies: 0 | 1 | 2;
  /** When to say a reaction, in English. A phrase with a Cue has no Reply Variants. */
  readonly cue?: string | undefined;
}

/** A single word, or a Build-up step of a few words. */
export interface WordBrief {
  readonly id: string;
  readonly situation: string;
  readonly intent: string;
  readonly sentence: PhraseBrief["sentence"];
}

/** One price a vendor says. `short` asks for the clipped spoken form, such as "thousand two". */
export interface PriceBrief {
  readonly amount: number;
  readonly reading: "full" | "short";
  readonly situation: string;
}

/** One dish to order. `name` is shown to learners; `description` tells the model which dish it is. */
export interface DishBrief {
  readonly slug: string;
  readonly name: string;
  readonly description: string;
}

export interface PackBriefs {
  readonly phrases: readonly PhraseBrief[];
  readonly prices: readonly PriceBrief[];
  readonly dishes: readonly DishBrief[];
  readonly words: readonly WordBrief[];
}
