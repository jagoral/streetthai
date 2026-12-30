import { politeWords, type VendorLine, type Voice } from "@streetthai/content";

export const highPoliteWord = "ká";

/** Why a line of a woman ends in ká and not in the kâ that the Learner knows. */
export type HighPoliteReason = "question" | "after-na";

/** The reason that holds for this line, or `undefined` when it does not end in ká. */
export function highPoliteReason({
  particle,
  syllables,
}: Pick<VendorLine, "particle" | "syllables">): HighPoliteReason | undefined {
  if (particle !== highPoliteWord) return undefined;
  return syllables.at(-2)?.soundSpelling === softener ? "after-na" : "question";
}

/**
 * The reason in words for a Learner with this voice. The first conversation and Listen to answers say it in the
 * same way, and only the reason that the Learner sees in the line.
 */
export function whyHighPoliteWord(voice: Voice, reason: HighPoliteReason): string {
  const where = reason === "question" ? "In a question" : `After ${softener}`;
  const known = politeWords.female.syllable.soundSpelling;
  return `${where}, ${voice === "female" ? `${known} becomes` : "women say"} ${highPoliteWord}.`;
}

const softener = "ná";
