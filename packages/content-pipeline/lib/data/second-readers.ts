/** What a second reader marks from 0 to 2 for each line, in the order of the digits. */
export const secondReadPoints = ["meaning", "correct", "real", "simple", "respect"] as const;

interface SecondReader {
  readonly name: string;
  /** What it does with the first file, before it sees more. */
  readonly first: string;
  readonly firstFile: "thai" | "situations";
}

/**
 * The models that read every text again. Each starts from another side than the blind reviewer, and one
 * is made by another company, because two readings by one model share its blind spots.
 */
export const secondReaders = {
  street: {
    name: "Street reader (Claude Sonnet 5.6)",
    first:
      "You grew up in Bangkok and know how people really talk at stalls, in taxis, at work and with neighbours. For each situation write the shortest respectful Thai line people really say there. Do not open the second file before that.",
    firstFile: "situations",
  },
  gemini: {
    name: "Blind reader (Gemini 4 Neon)",
    first:
      "You are a careful native-level reader of everyday spoken Thai. For each line write in English what it really says, precisely, and not what the speaker probably wanted. Note what is wrong or odd as Thai. The brackets give the man's ending, then the woman's.",
    firstFile: "thai",
  },
} as const satisfies Record<string, SecondReader>;

export const secondReadRules = [
  "Now you see the place, what the learner wants to do and the meaning on the card. Mark each line with five digits from 0 to 2, where 2 is right, 1 is something a careful native teacher would mark, and 0 is wrong, do not teach it:",
  "1. meaning: does the Thai say exactly what the card says? A near miss, such as ability for permission, is not a 2.",
  "2. correct: grammar, word order, the right word and classifier, the right ending for the man and for the woman.",
  "3. real: would Thai people really say this here? Stiff written words are not a 2.",
  "4. simple: is it about the shortest line people really say here? Padding is not a 2.",
  "5. respect: is it polite enough for the person spoken to, without being stiff?",
  "Many lines are fine and some are not. Invent no faults and excuse no real one. Give one plain English sentence for each line that loses a point.",
].join("\n");
