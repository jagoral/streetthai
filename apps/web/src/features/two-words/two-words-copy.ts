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

/** What the street shows, for somebody who does not see it. */
export function sceneWords({ toy, qualities }: TwoWordsView): string {
  if (toy === undefined)
    return "A street in Thailand on a sunny day, with a cat, a tuk-tuk, a chair, a tree and a shirt.";
  const name = toy === "tuktuk" ? "tuk-tuk" : toy;
  return qualities.length === 0
    ? `A street in Thailand. You have touched this: ${name}.`
    : `A street in Thailand. The ${name} is now ${qualities.join(", ")}.`;
}
