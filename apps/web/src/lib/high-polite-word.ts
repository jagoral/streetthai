import { politeWords, type VendorLine, type Voice } from "@streetthai/content";

/**
 * Why a line of a woman ends in ká and not in the kâ that the Learner knows. The first conversation and Listen
 * to answers say it in the same words, where the Learner meets it first.
 */
export function whyHighPoliteWord(voice: Voice): string {
  const known = politeWords.female.syllable.soundSpelling;
  return `In a question, and after ná, ${voice === "female" ? `${known} becomes` : "women say"} ${highPoliteWord}.`;
}

/** Whether a line ends in it. */
export function hasHighPoliteWord({ particle }: Pick<VendorLine, "particle">): boolean {
  return particle === highPoliteWord;
}

const highPoliteWord = "ká";
