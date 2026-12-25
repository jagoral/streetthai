import type { WordSetSummary, WordSummary } from "@streetthai/content";

export interface FoundWord {
  readonly set: WordSetSummary;
  readonly word: WordSummary;
}

export interface Found {
  readonly words: readonly FoundWord[];
  /** The sets with a name that fits. */
  readonly sets: readonly WordSetSummary[];
}

/**
 * What stands under `text` in the English words and in the names of the sets, at the start of any word, or
 * `undefined` before the second letter. Both keep the order of `sets`, but a word that fits only in its
 * explanation, such as "person (for counting)", comes after the others.
 */
export function findWords(sets: readonly WordSetSummary[], text: string): Found | undefined {
  const wanted = plain(text);
  if (wanted.length < 2) return undefined;
  const fits = (english: string) => ` ${plain(english)}`.includes(` ${wanted}`);
  const words = sets.flatMap((set) =>
    set.words.filter(({ meaning }) => fits(meaning)).map((word) => ({ set, word })),
  );
  const fitsItself = ({ word }: FoundWord) => fits(word.meaning.replaceAll(/\(.*?\)/g, ""));
  return {
    words: [...words.filter(fitsItself), ...words.filter((found) => !fitsItself(found))],
    sets: sets.filter(({ title }) => fits(title)),
  };
}

/** "1 word, 4 sets", and nothing for a part without a result. */
export function countFound({ words, sets }: Found): string {
  return [
    words.length > 0 && `${words.length} ${words.length === 1 ? "word" : "words"}`,
    sets.length > 0 && `${sets.length} ${sets.length === 1 ? "set" : "sets"}`,
  ]
    .filter((part) => part !== false)
    .join(", ");
}

/** Small letters without accents, and one space for everything between them. */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replaceAll(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
