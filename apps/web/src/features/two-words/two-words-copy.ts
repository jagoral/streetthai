import type { ToyId } from "./two-words-library.ts";
import type { TwoWordsView } from "./two-words-story.ts";

export const twoWordsTitle = "Two words";

export const twoWordsCopy = {
  close: "Close",
  words: "Words that change it",
  reset: "Start again",
  first: "Touch the cat",
  failed: "The street did not load.",
  again: "Try again",
} as const;

/** The meaning of a sentence that somebody said a moment ago. */
export function saidWords(speaker: ToyId, meaning: string): string {
  const name = speaker === "tuktuk" ? "ducks" : speaker;
  return `The ${name} said: “${meaning}”`;
}

/** What the street shows, for somebody who does not see it. */
export function sceneWords({ toy, qualities }: TwoWordsView): string {
  if (toy === undefined)
    return "A street in Thailand on a sunny day, with a cat, a tuk-tuk, a chair, a tree and a shirt.";
  const name = toy === "tuktuk" ? "tuk-tuk" : toy;
  return qualities.length === 0
    ? `A street in Thailand. You have touched this: ${name}.`
    : `A street in Thailand. The ${name} is now ${qualities.join(", ")}.`;
}
