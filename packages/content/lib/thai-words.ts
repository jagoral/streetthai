import type { Syllable } from "./schema.ts";
import { SyllableSplitError, thaiSyllables } from "./thai-syllables.ts";

/** A line as its Thai and the Sound Spelling of the same words. */
export interface WrittenLine {
  readonly thai: string;
  readonly syllables: readonly Syllable[];
}

/**
 * The Thai of a line in the pieces a row may break between: one per Sound Spelling word, with the
 * space that follows it. Joined, they are the same text. Thai that cannot be divided is one piece.
 */
export function thaiWords({ thai, syllables }: WrittenLine): readonly string[] {
  const starts = wordStarts(thai, syllables);
  return starts.map((start, index) => thai.slice(index === 0 ? 0 : start, starts[index + 1]));
}

function wordStarts(thai: string, syllables: readonly Syllable[]): readonly number[] {
  try {
    return thaiSyllables(thai, syllables)
      .filter((_, index) => index === 0 || syllables[index - 1]?.joinsNext === false)
      .map(({ from }) => from);
  } catch (error) {
    if (error instanceof SyllableSplitError) return [0];
    throw error;
  }
}
