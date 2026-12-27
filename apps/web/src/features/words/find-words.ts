import type {
  DishSummary,
  PhraseSummary,
  TopicSummary,
  WholeWordSet,
  WordSetSummary,
  WordSummary,
} from "@streetthai/content";
import { chosenTitle } from "../food/taste-choice.ts";
import { findDishes } from "./dish-search.ts";
import { answers, extraSetWords, extraWords } from "./extra-words.ts";
import { asksForAllDishes, isPlainlyNoFood, namesFood } from "./foods.ts";
import { endsInNo, exact, matchText, matchWords, type Matching } from "./matching.ts";
import { findTaste, type FoundTaste } from "./taste-search.ts";
import { findTopics, type FoundTopics, type SearchedTopic } from "./topic-search.ts";

export interface FoundWord {
  readonly set: WordSetSummary;
  readonly word: WordSummary;
}

export interface FoundPhrase {
  readonly phrase: PhraseSummary;
  readonly topic: Pick<TopicSummary, "id" | "title">;
}

export interface Found extends FoundTopics {
  readonly words: readonly FoundWord[];
  /** The sets with a name that fits. */
  readonly sets: readonly WordSetSummary[];
  /** Whether a set has the text as a whole word in its name and no word has it, so that the set is the answer. */
  readonly setsFirst: boolean;
  /** Whether the first phrase is the answer itself, as for "no", so that it stands over the words. */
  readonly phrasesFirst: boolean;
  /** Whether the first phrase is exactly the text. */
  readonly hasExactPhrase: boolean;
  readonly phrases: readonly FoundPhrase[];
  readonly dishes: readonly DishSummary[];
  /** Every dish of Food. */
  readonly allDishes: readonly DishSummary[];
  /** Whether the page of all dishes is an answer too, as for "menu". Never for a single food. */
  readonly leadsToFood: boolean;
  /** The dishes of Food by a taste, for a text such as "not spicy". */
  readonly taste: FoundTaste | undefined;
  /** Whether the page says how dishes are found: for a food, and without a dish here unless the text is plainly no food. */
  readonly saysHowDishesAreFound: boolean;
}

type FoundParts = Pick<
  Found,
  "words" | "sets" | "topics" | "phrases" | "dishes" | "leadsToFood" | "taste"
>;

/** Where the field "Find a word" looks. */
export interface FindIn {
  readonly sets: readonly WholeWordSet[];
  readonly phrases: readonly PhraseSummary[];
  /** The Topics, which are found too. A phrase without its Topic here is not found. */
  readonly topics: readonly SearchedTopic[];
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
 * "Yes" and "no" alone find first the phrase that is this answer.
 * A Topic is found by its title and by the titles of its Scenes, whatever else is found.
 * A dish is found by what it is, never by what is in it. A taste leads to Food, with that choice made there.
 */
export function findWords(where: FindIn, text: string): Found | undefined {
  const asTyped = matchText(text);
  if (asTyped === undefined) return undefined;
  const wordByWord = matchWords(text);
  const dishes = findDishes(where.dishes, text);
  const taste = findTaste(where.dishes, text);
  const saysHowDishesAreFound =
    taste === undefined &&
    (namesFood(text) || (dishes.length === 0 && !isPlainlyNoFood(text, where)));
  const leadsToFood = where.dishes.length > 0 && asksForAllDishes(text);
  const rest = {
    ...findTopics(where.topics, text, [asTyped, wordByWord]),
    dishes,
    allDishes: where.dishes,
    leadsToFood,
    taste,
    saysHowDishesAreFound,
  };
  const answer = answers.get(text.trim().toLowerCase());
  const looked = withAnswerFirst(look(where, asTyped), answer);
  const phrasesFirst = answer !== undefined && looked.phrases[0]?.phrase.id === answer;
  const hasExactPhrase = looked.phrases.some(
    ({ phrase }) => asTyped.rank(phrase.meaning) === exact,
  );
  const found = { ...looked, phrasesFirst, hasExactPhrase, ...rest };
  if (wordByWord === undefined) return found;
  const isRefused = endsInNo(text) && !hasExactPhrase;
  return isRefused ||
    isNothing({ ...found, topics: [], dishes: [], leadsToFood: false, taste: undefined })
    ? {
        ...withAnswerFirst(look(where, wordByWord), answer),
        phrasesFirst: false,
        hasExactPhrase,
        ...rest,
      }
    : found;
}

export function isNothing(found: Found): boolean {
  return countFound(found) === "";
}

/** "1 word, 4 sets, 1 topic, 2 phrases, 1 dish", and nothing for a part without a result. */
export function countFound(found: FoundParts): string {
  const { words, sets, topics, phrases, dishes, leadsToFood, taste } = found;
  return [
    ...count(words, "word"),
    ...count(sets, "set"),
    ...count(topics, "topic"),
    ...count(phrases, "phrase"),
    ...count(dishes, "dish", "dishes"),
    ...(leadsToFood ? ["all dishes in Food"] : []),
    ...(taste === undefined ? [] : [chosenTitle(taste.chosen, taste.dishes.length)]),
  ].join(", ");
}

function look(
  { sets, phrases, topics }: FindIn,
  matching: Matching,
): Pick<Found, "words" | "setsFirst" | "sets" | "phrases"> {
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
    sets: sets.filter(({ id, title }) => fits(title, extraSetWords[id])),
    phrases: phrases
      .filter(({ id, meaning }) => hasPhrases && fits(meaning, extraWords[id]))
      .toSorted(order)
      .flatMap((phrase) => {
        const topic = topics.find(({ id }) => id === phrase.topicId);
        return topic === undefined ? [] : [{ phrase, topic }];
      }),
  };
}

function withAnswerFirst<Looked extends Pick<Found, "phrases">>(
  looked: Looked,
  answer: string | undefined,
): Looked {
  const isAnswer = ({ phrase }: Found["phrases"][number]) => Number(phrase.id === answer);
  const phrases = looked.phrases.toSorted((one, other) => isAnswer(other) - isAnswer(one));
  return { ...looked, phrases };
}

type Ranked = Pick<PhraseSummary, "access" | "meaning">;

function rankedWord({ set: { access }, word: { meaning } }: FoundWord): Ranked {
  return { access, meaning };
}

function count(items: readonly unknown[], one: string, many = `${one}s`): readonly string[] {
  return items.length === 0 ? [] : [`${items.length} ${items.length === 1 ? one : many}`];
}
