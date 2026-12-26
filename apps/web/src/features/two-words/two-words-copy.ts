import type { TwoWordsView } from "./two-words-story.ts";

export const twoWordsTitle = "Two words";

export const twoWordsCopy = {
  close: "Close",
  animals: "Animals",
  words: "Words that describe",
  loading: "Loading the street",
  failed: "The street did not load.",
  again: "Try again",
} as const;

/** What the street shows, for somebody who does not see it. */
export function sceneWords({ animal, quality }: TwoWordsView): string {
  if (animal === undefined) return "A street in Thailand. A cat sleeps with a duck on its head.";
  return `A street in Thailand with this animal: ${animal}${quality === undefined ? "" : `, ${quality}`}.`;
}
