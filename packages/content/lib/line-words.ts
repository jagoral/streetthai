import type { Particle, Syllable } from "./schema.ts";

/** What a line needs to be read word by word. A `PhraseLine` and a `WordLine` have it. */
export interface WordedLine {
  readonly particle?: Particle | undefined;
  readonly syllables: readonly Syllable[];
  readonly wordMeanings?: readonly string[] | undefined;
}

/** One Sound Spelling word of a line, which may have several joined syllables. */
export interface LineWord {
  /** The place of its first syllable in the line. */
  readonly from: number;
  readonly syllables: readonly Syllable[];
  /** Whether it is the polite particle, whose meaning the app says and not the pack. */
  readonly isParticle: boolean;
  /** Its Word Meaning, when the line has them. The particle has none. */
  readonly meaning?: string;
}

/** The words of a line in the order they are said. */
export function lineWords({ particle, syllables, wordMeanings }: WordedLine): readonly LineWord[] {
  const groups: SyllableGroup[] = [];
  for (const [index, syllable] of syllables.entries()) {
    const last = groups.at(-1);
    if (last === undefined || syllables[index - 1]?.joinsNext === false) {
      groups.push({ from: index, syllables: [syllable] });
    } else {
      last.syllables.push(syllable);
    }
  }
  const particleAt = groups.findLastIndex(
    ({ syllables: said }) => said.length === 1 && said[0]?.soundSpelling === particle,
  );
  const meanings = [...(wordMeanings ?? [])];
  return groups.map((group, index) => {
    const isParticle = index === particleAt;
    const meaning = isParticle ? undefined : meanings.shift();
    return { ...group, isParticle, ...(meaning === undefined ? {} : { meaning }) };
  });
}

/**
 * For each word of `after`, the index of the same word in `before`, or `undefined` when it is new. Words
 * are matched from left to right and each only once, also when another word now stands in front of them. The
 * polite particle stays the same word when a question turns `kâ` into `ká`.
 */
export function matchWords(
  before: readonly LineWord[],
  after: readonly LineWord[],
): readonly (number | undefined)[] {
  const free = before.map(sameWordKey);
  return after.map((word) => {
    const at = free.indexOf(sameWordKey(word));
    if (at === -1) return undefined;
    free[at] = undefined;
    return at;
  });
}

/** Whether `line` says all words of `part`, one after another. */
export function saysWords(line: WordedLine, part: WordedLine): boolean {
  return placeOfWords(lineWords(line), lineWords(part)) !== undefined;
}

/** The place among `words` where all of `part` begins, one word after another, or `undefined`. */
export function placeOfWords(
  words: readonly LineWord[],
  part: readonly LineWord[],
): number | undefined {
  const wanted = part.map(sameWordKey);
  const said = words.map(sameWordKey);
  const at = said.findIndex((_, start) =>
    wanted.every((key, index) => said[start + index] === key),
  );
  return at === -1 ? undefined : at;
}

/** What two words have in common that sound the same, such as "gin/mid". */
export function sameWordKey({ isParticle, syllables }: LineWord): string | undefined {
  if (isParticle) return "particle";
  return syllables.map(({ soundSpelling, tone }) => `${soundSpelling}/${tone}`).join("-");
}

interface SyllableGroup {
  readonly from: number;
  readonly syllables: Syllable[];
}
