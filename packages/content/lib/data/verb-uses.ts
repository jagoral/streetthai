/** A line that no Topic has. It is recorded as a word card, without a tip and without answers. */
export interface NewVerbLine {
  /** The word card that says it. */
  readonly line: string;
  readonly meaning: string;
  readonly sentence: "statement" | "question";
  /** Who says it to whom, and when. */
  readonly situation: string;
  /** What it must say, for whoever writes the Thai. */
  readonly intent: string;
  /** Whether the Learner hears it and does not say it. */
  readonly isAnswer?: true;
}

export type VerbUseSource = (
  | { readonly phrase: string }
  /** What they say back to a phrase, by its English. */
  | { readonly answer: string; readonly to: string }
  | NewVerbLine
) & {
  /** The word card of the verb that the line says, where it is not the one it stands under. */
  readonly says?: string;
  /** The Sound Spelling of the word that the line is there for, where no word card says it. */
  readonly marks?: string;
};

/**
 * Two or three lines for each verb of the Word Set "Go, eat, sleep, buy", by the word card of the verb and
 * in the order a Learner sees them. They ask with the verb, say it, and say "not" or "already", so that
 * somebody sees that it never changes. The set is free, and everybody may hear these lines, also those of a
 * paid Topic. A line where the letters of the verb mean something else, such as "too spicy", is no use of it.
 */
export const verbUses: Readonly<Record<string, readonly VerbUseSource[]>> = {
  "word-do-go": [
    { phrase: "where-off-to" },
    { phrase: "out-for-walk" },
    { phrase: "im-off-see-you" },
  ],
  "word-do-come": [{ phrase: "where-from" }, { phrase: "on-holiday" }, { phrase: "food-not-here" }],
  "word-do-eat": [
    { phrase: "eaten-yet" },
    { phrase: "eaten-already" },
    { answer: "What did you have?", to: "eaten-already" },
  ],
  "word-do-drink": [
    { answer: "Have you had enough water?", to: "headache" },
    { phrase: "get-some-water", says: "word-do-eat" },
    {
      line: "use-dont-drink",
      meaning: "I don't drink",
      sentence: "statement",
      situation: "A new friend offers you a beer at dinner. You never drink alcohol.",
      intent:
        "Say that you do not drink alcohol, with nothing but the word for not and the verb for drink.",
    },
  ],
  "word-do-buy": [
    { phrase: "where-buy-ticket" },
    { phrase: "sim-card" },
    { answer: "No, I bought it at the market.", to: "made-this-yourself" },
  ],
  "word-do-sit": [
    { phrase: "can-i-sit-here" },
    { answer: "Sit anywhere you like.", to: "table-for-two" },
    { answer: "Someone's sitting here.", to: "can-i-sit-here" },
  ],
  "word-do-walk": [
    {
      line: "use-can-i-walk-there",
      meaning: "Can I walk there?",
      sentence: "question",
      situation: "You ask a local whether a place can be reached on foot.",
      intent: "Ask whether you can get there on foot: walk, go, can, and the question word.",
    },
    { answer: "You can walk from here.", to: "how-to-get-there" },
    {
      line: "use-cant-walk-there",
      meaning: "You can't walk there",
      sentence: "statement",
      situation:
        "A local answers a visitor who asked whether they can walk there. The way is closed.",
      intent: "Say that it is not possible to get there on foot: walk, go, not, can.",
      isAnswer: true,
    },
  ],
  "word-do-sleep": [
    {
      line: "use-off-to-bed",
      meaning: "I'm off to bed",
      sentence: "statement",
      situation: "It is late. You say good night to friends you travel with.",
      intent: "Say that you are going to bed now: go, sleep, already, and the softening ná.",
    },
    {
      line: "use-slept-little",
      meaning: "I didn't sleep much last night",
      sentence: "statement",
      situation: "A friend asks in the morning why you look tired.",
      intent: "Say that you slept little last night: last night, sleep, little.",
    },
    { phrase: "cant-sleep" },
  ],
  "word-do-wake-up": [
    {
      line: "use-awake-yet",
      meaning: "Are you awake yet?",
      sentence: "question",
      situation: "In the morning you write to a friend you travel with.",
      intent: "Ask whether your friend is awake yet: wake up, or, not yet.",
    },
    {
      line: "use-just-woke-up",
      meaning: "I've just woken up",
      sentence: "statement",
      situation: "A friend writes to you in the morning, and you were asleep until now.",
      intent: "Say that you have only just woken up: just now, wake up.",
    },
    {
      line: "use-getting-up-tomorrow",
      meaning: "What time are you getting up tomorrow?",
      sentence: "question",
      situation: "You plan the next morning with a friend you travel with.",
      intent: "Ask what time your friend gets up tomorrow: tomorrow, wake up, what time.",
    },
  ],
  "word-do-work": [
    { phrase: "what-do-you-do" },
    { phrase: "work-online" },
    { answer: "What did you do before?", to: "retired" },
  ],
  "word-do-wait": [
    {
      line: "use-long-wait",
      meaning: "Is it a long wait?",
      sentence: "question",
      situation: "You ask the staff at the door of a full restaurant.",
      intent: "Ask whether the wait is long: wait, long time, and the question word.",
    },
    { answer: "Just a moment, please.", to: "check-bill" },
    { answer: "I'm waiting in front of the building.", to: "coming-down" },
  ],
};

/** The lines that are recorded for the verbs alone. */
export const newVerbLines: readonly NewVerbLine[] = Object.values(verbUses).flatMap((uses) =>
  uses.flatMap((use) => ("line" in use ? [use] : [])),
);
