/** How to say each vowel letter that English does not have. Screen 4 of the intro and the first talk show it. */
export const vowelHelp = {
  ʉ: "Say “oo” as in “food”, with your lips spread, not round.",
  ɛ: "Say “e” as in “bed”, with your mouth a little more open.",
  ɔ: "Hold one sound between “ah” and “oh”, with your lips a little round.",
  ə: "Hold one steady “oh”, with your lips flat, not round.",
} as const;

/** What the intro says about a new vowel letter. The bar of ʉ looks like deleted text, so it is named first. */
export function helpWith(letter: NewVowel): string {
  return `${letter === "ʉ" ? "The line is part of the letter. " : ""}${vowelHelp[letter]}`;
}

/** A vowel letter of the Sound Spelling that English does not have. */
export type NewVowel = keyof typeof vowelHelp;
