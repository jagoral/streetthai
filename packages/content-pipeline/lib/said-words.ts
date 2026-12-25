import { thaiSyllables } from "@streetthai/content";
import type { ToneLine } from "./tone-check.ts";

/** One Sound Spelling word of a line, a piece per syllable. */
export interface SaidWord {
  readonly thai: string;
  readonly syllables: readonly SaidSyllable[];
}

interface SaidSyllable {
  readonly soundSpelling: string;
  readonly from: number;
  readonly to: number;
}

/** The words of a line in order, without its spaces. Two syllables can share a letter. */
export function saidWords({ thai, syllables }: ToneLine): readonly SaidWord[] {
  const spans = thaiSyllables(thai, syllables);
  const words: SaidSyllable[][] = [];
  for (const [index, { soundSpelling }] of syllables.entries()) {
    const syllable = { soundSpelling, ...(spans[index] ?? { from: 0, to: 0 }) };
    if (syllables[index - 1]?.joinsNext === true) words.at(-1)?.push(syllable);
    else words.push([syllable]);
  }
  return words.map((said) => {
    const start = said[0]?.from ?? 0;
    return {
      thai: thai.slice(start, said.at(-1)?.to),
      syllables: said.map(({ soundSpelling, from, to }) => ({
        soundSpelling,
        from: from - start,
        to: to - start,
      })),
    };
  });
}
