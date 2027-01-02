import type { LineActs } from "../acts/acts.ts";

/** What the words of a line do on the Learner's table: written down for each line, because a word alone can't tell it. */
export const lineActs: Readonly<Record<string, LineActs>> = {
  "like-it-a-lot": ["like", "a-lot", "nod"],
  "yes-i-like-it": ["like", "nod"],
};
