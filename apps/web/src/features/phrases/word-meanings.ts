import { lineWords, type LineWord, type PhraseLine, type WordLine } from "@streetthai/content";

/** A word of a line with the meaning that the app shows under it. */
export interface MeantWord extends LineWord {
  readonly meaning: string;
}

/**
 * The words of a line with their meanings, or none when the content gives the line no Word Meanings. The
 * polite particle gets its meaning from the app.
 */
export function meantWords(line: PhraseLine | WordLine): readonly MeantWord[] {
  if (line.wordMeanings === undefined) return [];
  return lineWords(line).map((word) => ({ ...word, meaning: meaningOf(word) }));
}

/** What the app shows under a word. */
export function meaningOf({ isParticle, meaning = "" }: LineWord): string {
  return isParticle ? politeWord : meaning;
}

const politeWord = "polite word";
