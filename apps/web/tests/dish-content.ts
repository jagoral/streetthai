import type { Dish, DishSentence, PhraseLine } from "@streetthai/content";
import { frozenPack } from "./frozen-pack.ts";
import { worstCaseCard } from "./phrase-content.ts";

/** Every dish of the frozen pack. */
export function packDishes(): readonly Dish[] {
  return frozenPack.dishes;
}

export function packDish(slug: string): Dish {
  const dish = frozenPack.dishes.find((candidate) => candidate.slug === slug);
  if (dish === undefined) throw new Error(`the pack has no ${slug}`);
  return dish;
}

/** The dish with the longest Thai sentence in the pack. */
export function longestDish(): Dish {
  const [longest] = frozenPack.dishes.toSorted(
    (dish, other) => other.sentences.male.thai.length - dish.sentences.male.thai.length,
  );
  if (longest === undefined) throw new Error("the pack has no dishes");
  return longest;
}

/**
 * A worst-case dish built only from the G2P golden corpus: the two longest street-survival
 * sentences with stacked tone marks as its two stored sentences, which share no stem, and their
 * long glosses as its name. Its description is about as long as one may be. It has no clips.
 */
export function worstCaseDish(): Dish {
  const card = worstCaseCard();
  return {
    slug: "worst-case",
    status: "placeholder",
    name: card.meaning,
    kind: "noodles",
    description:
      "Wide rice noodles stir-fried with dark soy sauce, morning glory and slow-cooked pork, in a thick and savoury gravy that the stall keeps warm in a wide steel pot",
    sentences: { male: sentence(card.lines.male), female: sentence(card.lines.female) },
  };
}

function sentence({ thai, particle, syllables }: PhraseLine): DishSentence {
  return { thai, particle, syllables };
}
