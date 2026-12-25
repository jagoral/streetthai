import type {
  DishSummary,
  PhraseSummary,
  TopicSummary,
  WordSetSummary,
  WordSummary,
} from "@streetthai/content";
import { extraDishWords, extraWords } from "./extra-words.ts";
import { endsInNo, exact, matchText, matchWords, type Matching } from "./matching.ts";

export interface FoundWord {
  readonly set: WordSetSummary;
  readonly word: WordSummary;
}

export interface FoundPhrase {
  readonly phrase: PhraseSummary;
  readonly topic: Pick<TopicSummary, "id" | "title">;
}

export interface Found {
  readonly words: readonly FoundWord[];
  /** The sets with a name that fits. */
  readonly sets: readonly WordSetSummary[];
  /** Whether a set has the text as a whole word in its name and no word has it, so that the set is the answer. */
  readonly setsFirst: boolean;
  readonly phrases: readonly FoundPhrase[];
  readonly dishes: readonly DishSummary[];
}

/** Where the field "Find a word" looks. */
export interface FindIn {
  readonly sets: readonly WordSetSummary[];
  readonly phrases: readonly PhraseSummary[];
  /** The Topics of the phrases. A phrase without its Topic here is not found. */
  readonly topics: readonly Pick<TopicSummary, "id" | "title">[];
  readonly dishes: readonly DishSummary[];
}

/**
 * What stands under `text` in the English words, in the names of the sets and in the phrases, at the start of
 * any word, or `undefined` before the second letter. What is exactly `text` comes first, then what is free,
 * for everybody, as the free Topics do. Then `text` as a whole word goes before its singular or plural, such
 * as "mango" for "mangos", and that before the start of a longer word. At the beginning goes before later on.
 * After them come those that fit only in their explanation, such as "person (for counting)", and last those
 * that fit through another English word, such as "restroom" for "toilet" and a phrase for the driver for
 * "taxi". When nothing has `text` as it stands, its words are looked for one by one.
 */
export function findWords(where: FindIn, text: string): Found | undefined {
  const asTyped = matchText(text);
  if (asTyped === undefined) return undefined;
  const wordByWord = matchWords(text);
  const found = look(where, asTyped);
  const isExact = found.phrases.some(({ phrase }) => asTyped.rank(phrase.meaning) === exact);
  if (wordByWord !== undefined && endsInNo(text) && !isExact) return look(where, wordByWord);
  if (wordByWord === undefined || !isNothing(found)) return found;
  return { ...look(where, wordByWord), dishes: dishesFor(where, matchWords(withoutNumbers(text))) };
}

export function isNothing(found: Found): boolean {
  return countFound(found) === "";
}

/** "1 word, 4 sets, 2 phrases, 1 dish", and nothing for a part without a result. */
export function countFound({ words, sets, phrases, dishes }: Omit<Found, "setsFirst">): string {
  return [
    ...count(words, "word"),
    ...count(sets, "set"),
    ...count(phrases, "phrase"),
    ...count(dishes, "dish", "dishes"),
  ].join(", ");
}

function look({ sets, phrases, topics, dishes }: FindIn, matching: Matching): Found {
  const { fits, isNamed, isAside, rank, hasPhrases } = matching;
  const order = (one: Ranked, other: Ranked) =>
    Number(rank(one.meaning) !== exact) - Number(rank(other.meaning) !== exact) ||
    Number(one.access !== "free") - Number(other.access !== "free") ||
    rank(one.meaning) - rank(other.meaning);
  const words = sets
    .flatMap((set) => set.words.map((word) => ({ set, word })))
    .filter(({ word }) => fits(word.meaning))
    .toSorted((one, other) => order(rankedWord(one), rankedWord(other)));
  return {
    words,
    setsFirst:
      sets.some(({ title }) => isNamed(title)) && words.every(({ word }) => isAside(word.meaning)),
    sets: sets.filter(({ title }) => fits(title)),
    phrases: phrases
      .filter(({ id, meaning }) => hasPhrases && fits(meaning, extraWords[id]))
      .toSorted(order)
      .flatMap((phrase) => {
        const topic = topics.find(({ id }) => id === phrase.topicId);
        return topic === undefined ? [] : [{ phrase, topic }];
      }),
    dishes: dishesFor({ dishes }, matching),
  };
}

function dishesFor(
  { dishes }: Pick<FindIn, "dishes">,
  matching: Matching | undefined,
): readonly DishSummary[] {
  if (matching?.hasDishes !== true) return [];
  const { fits, isOneOf, rank } = matching;
  const rankOf = ({ name, description }: DishSummary) =>
    fits(name) ? rank(name) : behindNames + rank(description);
  const spelled = dishes.filter((dish) => isOneOf(spellingsOf(dish)));
  const found = dishes.filter((dish) => fits(textOf(dish), spellingsOf(dish)));
  return (spelled.length > 0 ? spelled : found).toSorted(
    (one, other) => rankOf(one) - rankOf(other),
  );
}

/** "Two pad thai" is about the dish, but "three nights" is not about two. */
function withoutNumbers(text: string): string {
  return text.replaceAll(/\b(?:one|two|three|four|\d+)\b/gi, " ");
}

/** A dish with the text in its name goes before every dish that has it in its description. */
const behindNames = 100;

/** "Som tam. Sweet, sour and spicy green papaya salad" */
function textOf({ name, description }: DishSummary): string {
  return `${name}. ${description}`;
}

/** What else people type for a dish, which is searched and never shown. */
function spellingsOf({ slug, name }: DishSummary): readonly string[] {
  return [asOneWord(name), ...(extraDishWords[slug] ?? [])];
}

/** "somtam", as many people type the name of a dish. */
function asOneWord(name: string): string {
  return name.toLowerCase().replaceAll(" ", "");
}

type Ranked = Pick<PhraseSummary, "access" | "meaning">;

function rankedWord({ set: { access }, word: { meaning } }: FoundWord): Ranked {
  return { access, meaning };
}

function count(items: readonly unknown[], one: string, many = `${one}s`): readonly string[] {
  return items.length === 0 ? [] : [`${items.length} ${items.length === 1 ? one : many}`];
}
