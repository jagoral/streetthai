import { createContentCatalog, type Dish, type PhraseLine } from "@streetthai/content";
import { worstCaseCard } from "./phrase-content.ts";

const seededDishes = await createContentCatalog("internal").listDishes();

/** The committed placeholder dishes, as the composition root loads them. */
export function seedDishes(): readonly Dish[] {
  return seededDishes;
}

/**
 * A worst-case dish built only from the G2P golden corpus: the two longest street-survival
 * sentences with stacked tone marks as its two stored sentences, which share no stem, and their
 * long glosses as its name.
 */
export function worstCaseDish(): Dish {
  const card = worstCaseCard();
  return {
    slug: "worst-case",
    status: "placeholder",
    name: card.meaning,
    sentences: { male: sentence(card.lines.male), female: sentence(card.lines.female) },
  };
}

function sentence({ thai, particle, syllables }: PhraseLine): Dish["sentences"]["male"] {
  return { thai, particle, syllables };
}
