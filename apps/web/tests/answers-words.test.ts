import { expect, test } from "vitest";
import { comeBackNote, endTitle } from "../src/features/answer-drill/answers-words.ts";

test.each([
  [0, 0, "You understood all six", undefined],
  [2, 2, "Two to hear again", "The two you missed come back next time."],
  [0, 1, "You understood five at the first try", "The one you missed comes back next time."],
  [0, 5, "You understood one at the first try", "The five you missed come back next time."],
  [1, 3, "One to hear again", "The three you missed come back next time."],
  [0, 6, "You heard all six again", "They come back next time."],
])(
  "with %i missed now and %i at the first try the end is honest",
  (missed, comeBack, title, note) => {
    const counts = { total: 6, missed, comeBack };
    expect(endTitle(counts)).toBe(title);
    expect(comeBackNote(counts)).toBe(note);
  },
);
