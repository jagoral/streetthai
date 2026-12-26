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
  {
    id: "word-do-call",
    decision: "Cut",
    reason:
      'The voices cannot say it: both read the short word for "call" as the long word for "telephone". The set "Meet, send, play, stop" has eight words without it and "find".',
  },
  {
    id: "word-do-find",
    decision: "Cut",
    reason:
      "The man's voice cannot say it: the tone of the word rises, and in the recording it measures high. A learner would copy another word.",
  },
  {
    id: "im-a-designer",
    decision: "Hold",
    reason:
      "No dictionary we have confirms the tone of the last syllable, so the voices do not say it yet.",
  },
];
