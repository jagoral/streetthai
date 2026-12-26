import type { DishSummary } from "@streetthai/content";
import { extraDishWords } from "./extra-words.ts";
import { asksAboutFood, formsOf, no, smallWords, wordsOf } from "./matching.ts";

/**
 * The kinds of dishes that the field "Find a word" knows, with every dish of that kind. A kind says what a
 * dish is. What is in a dish never stands here: "shrimp" or "egg" would find the few dishes that name it, and
 * a Learner who avoids it would take all others for safe.
 */
export const dishKinds: readonly DishKind[] = [
  {
    said: ["noodle"],
    slugs: ["boat-noodles", "tom-yum-noodles", "pad-thai", "pad-see-ew", "rad-na", "khao-soi"],
  },
  { said: ["fried noodle", "stir fried noodle"], slugs: ["pad-thai", "pad-see-ew"] },
  { said: ["wide noodle"], slugs: ["pad-see-ew", "rad-na"] },
  { said: ["noodle soup", "noodles soup"], slugs: ["boat-noodles", "tom-yum-noodles", "khao-soi"] },
  {
    said: ["soup"],
    slugs: ["tom-yum-goong", "tom-kha-gai", "boat-noodles", "tom-yum-noodles", "khao-soi"],
  },
  { said: ["curry"], slugs: ["green-curry", "massaman-curry", "panang-curry", "khao-soi"] },
  { said: ["salad"], slugs: ["som-tam", "larb-moo", "nam-tok-moo"] },
  { said: ["fried rice"], slugs: ["khao-pad"] },
  { said: ["sticky rice"], slugs: ["sticky-rice", "mango-sticky-rice"] },
  {
    said: ["stir fried", "stir fry"],
    slugs: ["pad-kra-pao", "pad-thai", "pad-see-ew", "pad-pak-boong", "kana-moo-krob"],
  },
  {
    said: ["pad", "phad"],
    slugs: ["pad-thai", "pad-kra-pao", "pad-see-ew", "pad-pak-boong", "khao-pad", "kana-moo-krob"],
  },
  { said: ["omelette", "omelet"], slugs: ["khao-kai-jiao"] },
  { said: ["porridge", "joke"], slugs: ["joke"] },
  { said: ["dessert"], slugs: ["mango-sticky-rice"] },
  { said: ["tea"], slugs: ["thai-iced-tea"] },
  { said: ["smoothie", "shake", "fruit smoothie", "fruit shake"], slugs: ["mango-smoothie"] },
];

interface DishKind {
  readonly said: readonly string[];
  readonly slugs: readonly string[];
}

/**
 * The dishes that are what `text` says: by their name, another name or a kind of dish. Every word has to
 * belong to that one name, in its order, and only the last one may be unfinished, so "chicken" is not
 * "chicken rice" and "chicken curry" is no dish here. Descriptions are never searched.
 */
export function findDishes(dishes: readonly DishSummary[], text: string): readonly DishSummary[] {
  const wanted = meantWords(text);
  if (asksAboutFood(text) || wanted.includes(no)) return [];
  const found = dishesNamed(dishes, wanted);
  return found.length === 0 && wanted[0] === "thai" ? dishesNamed(dishes, wanted.slice(1)) : found;
}

function dishesNamed(
  dishes: readonly DishSummary[],
  wanted: readonly string[],
): readonly DishSummary[] {
  if (wanted.join("").length < 2) return [];
  const whole = wanted.join(" ");
  const spelled = dishes.filter(
    (dish) => asOneWord(dish.name) === whole || otherNamesOf(dish).includes(whole),
  );
  if (spelled.length > 0) return spelled.toSorted((one, other) => rankOf(one) - rankOf(other));
  return dishes
    .map((dish) => ({ dish, place: placeOf(dish, wanted) }))
    .filter(({ place }) => place < notFound)
    .toSorted((one, other) => one.place - other.place || rankOf(one.dish) - rankOf(other.dish))
    .map(({ dish }) => dish);
}

const notFound = 1000;

/** The lower, the better: the whole name, its beginning, another name, and then the kinds in their order. */
function placeOf(dish: DishSummary, wanted: readonly string[]): number {
  const { name, kinds, others } = namesOf(dish);
  if (isName(name, wanted)) return 0;
  if (wanted.length > 1 && isName(name.slice(0, wanted.length), wanted)) return 1;
  if (others.some((one) => isName(one, wanted, 3))) return 2;
  const places = kinds
    .filter(({ said }) => said.some((kind) => isName(wordsOf(kind), wanted)))
    .map(({ slugs }) => slugs.indexOf(dish.slug));
  return Math.min(notFound, ...places.map((place) => 3 + place));
}

/** How well known a dish is among its kind. It decides between two that fit alike, as "tom yum" does. */
function rankOf(dish: DishSummary): number {
  return Math.min(...namesOf(dish).kinds.map(({ slugs }) => slugs.indexOf(dish.slug)), notFound);
}

interface DishNames {
  readonly name: readonly string[];
  readonly kinds: readonly DishKind[];
  /** The other names, and every name with a kind behind it, as in "pad thai noodles". */
  readonly others: readonly (readonly string[])[];
}

const known = new WeakMap<DishSummary, DishNames>();

/** The names of a dish in single words, kept because each letter that the Learner types asks for them. */
function namesOf(dish: DishSummary): DishNames {
  const before = known.get(dish);
  if (before !== undefined) return before;
  const kinds = dishKinds.filter(({ slugs }) => slugs.includes(dish.slug));
  const names = [dish.name, ...otherNamesOf(dish)];
  const withKind = names.flatMap((one) =>
    kinds.flatMap(({ said }) => said.map((kind) => `${one} ${kind}`)),
  );
  const all = { name: wordsOf(dish.name), kinds, others: [...names, ...withKind].map(wordsOf) };
  known.set(dish, all);
  return all;
}

/**
 * Whether `wanted` is this name, though its last word may be a singular or plural, or unfinished. One word
 * alone needs five letters for that: "muss" can be mussels, and not only "mussaman". `least` is how many the
 * last of several words needs: "pork s" can be a soup, and not only "pork skewers".
 */
function isName(name: readonly string[], wanted: readonly string[], least = 1): boolean {
  const isBegun = (wanted.at(-1)?.length ?? 0) >= (wanted.length > 1 ? least : 5);
  return (
    name.length === wanted.length &&
    name.every((word, index) => {
      const typed = wanted[index] ?? "";
      if (index < name.length - 1) return word === typed;
      return (isBegun && word.startsWith(typed)) || formsOf(typed).includes(word);
    })
  );
}

/** What else people type for a dish, which is searched and never shown. */
function otherNamesOf({ slug }: DishSummary): readonly string[] {
  return extraDishWords[slug] ?? [];
}

/** "somtam", as many people type a name. It has to be whole: "gai" is chicken, and not "gaiyang". */
function asOneWord(name: string): string {
  return wordsOf(name).join("");
}

/** "Two pad thai please" is "pad thai". A word such as "with" stays: "chicken with rice" is no name. */
function meantWords(text: string): readonly string[] {
  return wordsOf(text).filter(
    (word) => joining.has(word) || !(smallWords.has(word) || aroundDishes.test(word)),
  );
}

const joining: ReadonlySet<string> = new Set(["with", "and", "or", "in", "from", "on", "by"]);

const aroundDishes = /^(?:one|two|three|four|\d+|dish|dishes|drink)$/;
