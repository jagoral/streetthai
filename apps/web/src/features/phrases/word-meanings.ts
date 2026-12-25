import { lineWords, type LineWord, type PhraseLine, type WordLine } from "@streetthai/content";
import { useMemo } from "react";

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

/** The meanings alone, the same list until the line changes, or `undefined` when there are none. */
export function useWordMeanings(
  line: PhraseLine | WordLine | undefined,
): readonly string[] | undefined {
  return useMemo(() => {
    const words = line === undefined ? [] : meantWords(line);
    return words.length === 0 ? undefined : words.map(({ meaning }) => meaning);
  }, [line]);
}

/** What the app shows under a word. */
export function meaningOf({ isParticle, meaning = "" }: LineWord): string {
  return isParticle ? politeWord : meaning;
}

const politeWord = "polite word";
