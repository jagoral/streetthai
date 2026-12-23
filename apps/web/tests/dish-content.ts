import {
  createContentCatalog,
  packEntriesFrom,
  parseStudioPack,
  type Dish,
  type DishSentence,
  type PhraseLine,
} from "@streetthai/content";
import thinSlicePack from "../../../src/content/packs/thin-slice.json";
import { worstCaseCard } from "./phrase-content.ts";

const catalog = createContentCatalog("internal", packEntriesFrom([parseStudioPack(thinSlicePack)]));
const committedDishes = await catalog.listDishes();

/** Every dish of the committed pack. */
export function packDishes(): readonly Dish[] {
  return committedDishes;
}

export function packDish(slug: string): Dish {
  const dish = committedDishes.find((candidate) => candidate.slug === slug);
  if (dish === undefined) throw new Error(`the pack has no ${slug}`);
  return dish;
}

/** The dish with the longest Thai sentence in the pack. */
export function longestDish(): Dish {
  const [longest] = committedDishes.toSorted(
    (dish, other) => other.sentences.male.thai.length - dish.sentences.male.thai.length,
  );
  if (longest === undefined) throw new Error("the pack has no dishes");
  return longest;
}

/**
 * A worst-case dish built only from the G2P golden corpus: the two longest street-survival
 * sentences with stacked tone marks as its two stored sentences, which share no stem, and their
 * long glosses as its name. It has no clips.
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

function sentence({ thai, particle, syllables }: PhraseLine): DishSentence {
  return { thai, particle, syllables };
}
