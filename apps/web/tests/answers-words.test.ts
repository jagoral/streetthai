import { expect, test } from "vitest";
import { comeBackNote, endTitle } from "../src/features/answer-drill/answers-words.ts";

test.each([
  [0, 0, "You understood all six", undefined],
  [2, 2, "Two to hear again", undefined],
  [1, 3, "One to hear again", undefined],
  [0, 1, "You got all six. One of them needed another try.", "You will hear this one again later."],
  [
    0,
    5,
    "You got all six. Five of them needed another try.",
    "You will hear these five again later.",
  ],
  [0, 6, "You got all six after another try", "You will hear these six again later."],
])(
  "with %i missed now and %i missed at the first try the end is honest",
  (missed, comeBack, title, note) => {
    const counts = { total: 6, missed, comeBack };
    expect(endTitle(counts)).toBe(title);
    expect(comeBackNote(counts)).toBe(note);
  },
);
