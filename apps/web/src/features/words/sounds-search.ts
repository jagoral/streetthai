import { formsOf, smallWords, wordsOf } from "./matching.ts";

/** Whether the text asks how Thai is read or pronounced, which the page "How to read the sounds" answers. */
export function asksForSounds(text: string): boolean {
  const meant = wordsOf(text).filter((word) => !(smallWords.has(word) || word === "thai"));
  return (
    meant.length > 0 && meant.every((word) => formsOf(word).some((form) => ofSounds.has(form)))
  );
}

const ofSounds: ReadonlySet<string> = new Set([
  "tone",
  "alphabet",
  "letter",
  "vowel",
  "consonant",
  "sound",
  "spelling",
  "pronunciation",
  "pronounce",
]);
