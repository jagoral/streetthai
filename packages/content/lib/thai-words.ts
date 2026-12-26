import { repeatMark } from "./data/thai-spelling.ts";
import type { Syllable } from "./schema.ts";
import { SyllableSplitError, thaiSyllables } from "./thai-syllables.ts";

/** A line as its Thai and the Sound Spelling of the same words. */
export interface WrittenLine {
  readonly thai: string;
  readonly syllables: readonly Syllable[];
}

/**
 * The Thai of a line as its Sound Spelling words, each in the pieces a row may break between when the
 * whole word is too wide: one per syllable, or one for two syllables that share a letter. A space
 * ends the piece before it. Joined, they are the same text. Thai that cannot be divided is one piece.
 */
export function thaiWords({ thai, syllables }: WrittenLine): readonly (readonly string[])[] {
  const starts = pieceStarts(thai, syllables);
  const words: string[][] = [];
  for (const [index, { from, opensWord }] of starts.entries()) {
    const piece = thai.slice(index === 0 ? 0 : from, starts[index + 1]?.from);
    if (opensWord) words.push([piece]);
    else words.at(-1)?.push(piece);
  }
  return words;
}

/**
 * The words that open a new sentence or clause inside a line, by their place in it. Thai writes a space
 * only there and after its repeat mark, which does not count.
 */
export function sentenceStarts(line: WrittenLine): readonly number[] {
  const words = thaiWords(line).map((pieces) => pieces.join(""));
  return words.flatMap((_word, index) => {
    const before = words[index - 1];
    return before?.endsWith(" ") === true && !before.endsWith(`${repeatMark} `) ? [index] : [];
  });
}

interface PieceStart {
  readonly from: number;
  readonly opensWord: boolean;
}

function pieceStarts(thai: string, syllables: readonly Syllable[]): readonly PieceStart[] {
  try {
    const spans = thaiSyllables(thai, syllables);
    return spans.flatMap(({ from }, index) => {
      const opensWord = index === 0 || syllables[index - 1]?.joinsNext === false;
      const sharesLetter = from < (spans[index - 1]?.to ?? 0);
      return opensWord || !sharesLetter ? [{ from, opensWord }] : [];
    });
  } catch (error) {
    if (error instanceof SyllableSplitError) return [{ from: 0, opensWord: true }];
    throw error;
  }
}
