import type { PhraseLine, Syllable } from "@streetthai/content";
import { wordsOfLine } from "../../components/tone-syllables.tsx";

export interface LineWords {
  readonly words: readonly (readonly Syllable[])[];
  readonly polite: readonly Syllable[];
}

/** The words of a line, and its polite word, which is the last one. */
export function wordsOf({ syllables }: Pick<PhraseLine, "syllables">): LineWords {
  const words = wordsOfLine(syllables);
  return { words: words.slice(0, -1), polite: words.at(-1) ?? [] };
}

/** Sound Spelling as a screen reader gets it, such as `sà-wàt-dii kráp`. */
export function spelled(words: LineWords["words"]): string {
  return words.map((word) => word.map(({ soundSpelling }) => soundSpelling).join("-")).join(" ");
}
