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
 * `undefined` before the second letter. Words that begin with `text` come first, and those that fit only in
 * their explanation, such as "person (for counting)", come last. Otherwise both keep the order of `sets`.
 */
export function findWords(sets: readonly WordSetSummary[], text: string): Found | undefined {
  const wanted = plain(text);
  if (wanted.length < 2) return undefined;
  const fits = (english: string) => ` ${plain(english)}`.includes(` ${wanted}`);
  const words = sets.flatMap((set) =>
    set.words.filter(({ meaning }) => fits(meaning)).map((word) => ({ set, word })),
  );
  const rank = ({ word: { meaning } }: FoundWord) => {
    if (plain(meaning).startsWith(wanted)) return 0;
    return fits(meaning.replaceAll(/\(.*?\)/g, "")) ? 1 : 2;
  };
  return {
    words: words.toSorted((one, other) => rank(one) - rank(other)),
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
