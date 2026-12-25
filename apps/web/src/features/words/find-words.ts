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
  /** Whether a set has the text as a whole word in its name and no word has it, so that the set is the answer. */
  readonly setsFirst: boolean;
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
 * at the start of any word, or `undefined` before the second letter. What is exactly `text` comes first, then
 * what is free, for everybody, as the free Topics do. Then `text` as a whole word goes before its singular or
 * plural, such as "mango" for "mangos", and that before the start of a longer word. At the beginning goes before later on. After them come
 * those that fit only in their explanation, such as "person (for counting)", and last those that say the same
 * with another English word, such as "restroom" for "toilet".
 */
export function findWords({ sets, phrases, topics }: FindIn, text: string): Found | undefined {
  const wanted = plain(text);
  if (wanted.length < 2) return undefined;
  const others = otherWordsFor(wanted);
  const forms = [wanted, ...singlesOf(wanted)].flatMap(withPlurals);
  const has = (english: string, part: string) => ` ${plain(english)}`.includes(` ${part}`);
  const hasWhole = (english: string, part: string) => ` ${plain(english)} `.includes(` ${part} `);
  const fits = (english: string) =>
    [wanted, ...others].some((part) => has(english, part)) ||
    forms.some((form) => hasWhole(english, form));
  const isNamed = (title: string) =>
    [...forms, ...others.flatMap(withPlurals)].some((form) => hasWhole(title, form));
  const rank = (meaning: string) => {
    const said = meaning.replaceAll(/\(.*?\)/g, "");
    const isFirst = (parts: readonly string[]) =>
      parts.some((part) => plain(said).startsWith(part)) ? 0 : 1;
    if (forms.includes(plain(said))) return exact;
    if (hasWhole(said, wanted)) return isFirst([wanted]);
    if (forms.some((form) => hasWhole(said, form))) return 2 + isFirst(forms);
    if (has(said, wanted)) return 4 + isFirst([wanted]);
    return has(meaning, wanted) ? onlyExplained : onlyExplained + 1;
  };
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
      sets.some(({ title }) => isNamed(title)) &&
      words.every(({ word }) => rank(word.meaning) >= onlyExplained),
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
export function countFound({ words, sets, phrases }: Omit<Found, "setsFirst">): string {
  return [...count(words, "word"), ...count(sets, "set"), ...count(phrases, "phrase")].join(", ");
}

/** The rank of a meaning that is the text and nothing more. */
const exact = -1;

/** The rank of a meaning that has the text only in its explanation. */
const onlyExplained = 6;

type Ranked = Pick<PhraseSummary, "access" | "meaning">;

function rankedWord({ set: { access }, word: { meaning } }: FoundWord): Ranked {
  return { access, meaning };
}

function count(items: readonly unknown[], one: string): readonly string[] {
  return items.length === 0 ? [] : [`${items.length} ${items.length === 1 ? one : `${one}s`}`];
}

/** "bag" for "bags" and "class" for "classes", from four letters, because "bus" and "gas" are no plurals. */
function singlesOf(wanted: string): readonly string[] {
  if (wanted.length < 4 || !wanted.endsWith("s")) return [];
  return [
    wanted.slice(0, -1),
    ...(/.{2}(?:s|x|z|o|ch|sh)es$/.test(wanted) ? [wanted.slice(0, -2)] : []),
    ...(wanted.endsWith("ies") ? [`${wanted.slice(0, -3)}y`] : []),
  ];
}

function withPlurals(single: string): readonly string[] {
  return [single, `${single}s`, `${single}es`, single.replace(/y$/, "ies")];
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
