import type { VerbUseSource } from "./verb-uses.ts";

/**
 * The note that tells mâi, "not", and mái, which asks, apart. Both sound the same but for their tone. Two AI
 * readers checked its words, so a change to them needs both again.
 */
export const notOrQuestion = {
  /** The key of its two lines among the stored lines. No word card has it. */
  id: "not-or-question",
  /** The free Word Set whose page it stands on. */
  setId: "question-words",
  title: "mâi or mái?",
  text: "Mâi, not, usually goes before a verb or a describing word. Mái goes at the end of a positive sentence, before the polite word, to make a yes-or-no question.",
} as const;

/**
 * What a seller asks and what the Learner answers, with the same words but for the two that the note is about.
 * The question is an answer to a phrase of a paid Topic. Everybody may hear this one line of it.
 */
export const notOrQuestionUses: Readonly<Record<string, readonly VerbUseSource[]>> = {
  [notOrQuestion.id]: [
    { answer: "Would you like a bag?", to: "take-two", marks: "mái" },
    { phrase: "no-bag", marks: "mâi" },
  ],
};
