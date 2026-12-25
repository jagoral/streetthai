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
 * at the start of any word, or `undefined` before the second letter. Words and phrases that begin with `text`
 * come first, then those that have it later, then those that fit only in their explanation, such as "person
 * (for counting)", and last those that say the same with another English word, such as "restroom" for "toilet".
 * Otherwise all keep their order. The free phrases stand before all others, for everybody, as the free Topics do.
 */
export function findWords({ sets, phrases, topics }: FindIn, text: string): Found | undefined {
  const wanted = plain(text);
  if (wanted.length < 2) return undefined;
  const others = otherWordsFor(wanted);
  const has = (english: string, part: string) => ` ${plain(english)}`.includes(` ${part}`);
  const fits = (english: string) => [wanted, ...others].some((part) => has(english, part));
  const words = sets.flatMap((set) =>
    set.words.filter(({ meaning }) => fits(meaning)).map((word) => ({ set, word })),
  );
  const rank = (meaning: string) => {
    if (plain(meaning).startsWith(wanted)) return 0;
    if (has(meaning.replaceAll(/\(.*?\)/g, ""), wanted)) return 1;
    return has(meaning, wanted) ? 2 : 3;
  };
  return {
    words: words.toSorted((one, other) => rank(one.word.meaning) - rank(other.word.meaning)),
    sets: sets.filter(({ title }) => fits(title)),
    phrases: phrases
      .filter(({ meaning }) => fits(meaning))
      .toSorted(
        (one, other) =>
          Number(one.access !== "free") - Number(other.access !== "free") ||
          rank(one.meaning) - rank(other.meaning),
      )
      .flatMap((phrase) => {
        const topic = topics.find(({ id }) => id === phrase.topicId);
        return topic === undefined ? [] : [{ phrase, topic }];
      }),
  };
}

/** "1 word, 4 sets, 2 phrases", and nothing for a part without a result. */
export function countFound({ words, sets, phrases }: Found): string {
  return [...count(words, "word"), ...count(sets, "set"), ...count(phrases, "phrase")].join(", ");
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
    .replaceAll(/['’](?=ll\b)/gu, " ")
    .replaceAll(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
