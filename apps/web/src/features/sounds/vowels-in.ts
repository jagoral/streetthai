import type { Syllable } from "@streetthai/content";
import { vowelHelp, type NewVowel } from "./vowel-help.ts";

/**
 * The vowel letter of a line that English does not have, where the line has just one. Two of them would need more
 * words than stay calm beside a line, and the sound intro teaches them all.
 */
export function onlyNewVowelIn(syllables: readonly Syllable[]): NewVowel | undefined {
  const letters = syllables.flatMap(({ soundSpelling }) => [...soundSpelling.normalize("NFD")]);
  const [vowel, ...others] = new Set(letters.filter(isNewVowel));
  return others.length === 0 ? vowel : undefined;
}

function isNewVowel(letter: string): letter is NewVowel {
  return Object.hasOwn(vowelHelp, letter);
}
