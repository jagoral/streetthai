import type { PhraseSummary, TopicSummary, WordSetSummary, WordSummary } from "@streetthai/content";
import { otherWordsFor } from "./other-words.ts";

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
  readonly phrases: readonly FoundPhrase[];
}

/** Where the field "Find a word" looks. */
export interface FindIn {
  readonly sets: readonly WordSetSummary[];
  readonly phrases: readonly PhraseSummary[];
  /** The Topics of the phrases. A phrase without its Topic here is not found. */
  readonly topics: readonly Pick<TopicSummary, "id" | "title">[];
}

/**
 * What stands under `text` in the English words, in the names of the sets and in the meanings of the phrases,
 * at the start of any word, or `undefined` before the second letter. What is free comes first, for everybody, as
 * the free Topics do. Then `text` as a whole word goes before the start of a longer one, and at the beginning
 * before later on. After them come those that fit only in their explanation, such as "person (for counting)",
 * and last those that have it without its plural "s", unless a set has the plural in its name, or say the same
 * with another English word, such as "restroom" for "toilet".
 */
export function findWords({ sets, phrases, topics }: FindIn, text: string): Found | undefined {
  const wanted = plain(text);
  if (wanted.length < 2) return undefined;
  const has = (english: string, part: string) => ` ${plain(english)}`.includes(` ${part}`);
  const isPlural = wanted.length >= 5 && wanted.endsWith("s");
  const isSetName = sets.some(({ title }) => has(title, wanted));
  const others = [
    ...otherWordsFor(wanted),
    ...(isPlural && !isSetName ? [wanted.slice(0, -1)] : []),
  ];
  const fits = (english: string) => [wanted, ...others].some((part) => has(english, part));
  const rank = (meaning: string) => {
    const said = meaning.replaceAll(/\(.*?\)/g, "");
    if (!has(meaning, wanted)) return 5;
    if (!has(said, wanted)) return 4;
    const isWhole = ` ${plain(said)} `.includes(` ${wanted} `);
    return (isWhole ? 0 : 2) + (plain(said).startsWith(wanted) ? 0 : 1);
  };
  const order = (one: Ranked, other: Ranked) =>
    Number(one.access !== "free") - Number(other.access !== "free") ||
    rank(one.meaning) - rank(other.meaning);
  return {
    words: sets
      .flatMap((set) => set.words.map((word) => ({ set, word })))
      .filter(({ word }) => fits(word.meaning))
      .toSorted((one, other) => order(rankedWord(one), rankedWord(other))),
    sets: sets.filter(({ title }) => fits(title)),
    phrases: phrases
      .filter(({ meaning }) => fits(meaning))
      .toSorted(order)
      .flatMap((phrase) => {
        const topic = topics.find(({ id }) => id === phrase.topicId);
        return topic === undefined ? [] : [{ phrase, topic }];
      }),
  };
}

export function isNothing(found: Found): boolean {
  return countFound(found) === "";
}

/** "1 word, 4 sets, 2 phrases", and nothing for a part without a result. */
export function countFound({ words, sets, phrases }: Found): string {
  return [...count(words, "word"), ...count(sets, "set"), ...count(phrases, "phrase")].join(", ");
}

type Ranked = Pick<PhraseSummary, "access" | "meaning">;

function rankedWord({ set: { access }, word: { meaning } }: FoundWord): Ranked {
  return { access, meaning };
}

function count(items: readonly unknown[], one: string): readonly string[] {
  return items.length === 0 ? [] : [`${items.length} ${items.length === 1 ? one : `${one}s`}`];
}

/**
 * Small letters without accents, and one space for everything between them. "I'm" is "im", as people type it,
 * but "I'll" is two words, because "ill" is another one.
 */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replaceAll(/['’](?=ll?\b)/gu, " ")
    .replaceAll(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
