import type { Proposal } from "./types.ts";

/** Items that need a decision other than Approve. Phrases the map replaced are in `verdicts`. */
export const proposals: readonly Proposal[] = [
  {
    id: "tone-polite-particle-statement",
    decision: "Cut",
    reason:
      "Code adds the polite particle to match the voice, so it cannot be a word of its own. Nearly every line of the library ends in it, so the blind test hears it there.",
  },
  {
    id: "tone-polite-particle-question",
    decision: "Cut",
    reason: "The pair of the item above. Any question said by the female voice ends in it.",
  },
  {
    id: "intro-exchange",
    decision: "Cut",
    reason:
      'The Sound Spelling intro says "already" in its place. That word has the same vowel, brings in the high tone, and is needed every day.',
  },
  {
    id: "word-bird",
    decision: "Cut",
    reason:
      "The voice cannot say it. In all 12 takes, with both voices and two openings, the word came out long and sinking, and the check heard another word. The set Animals has nine words without it.",
  },
];
