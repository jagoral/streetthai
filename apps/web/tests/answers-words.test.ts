import { expect, test } from "vitest";
import {
  againLabel,
  answersDetail,
  endNote,
  endTitle,
  opensLater,
} from "../src/features/answer-drill/answers-words.ts";

test.each([
  [0, 0, "All six were right", "Hear them again, word by word."],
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
    expect(endNote(counts)).toBe(note);
  },
);

test("the page and the row say how many phrases are missing", () => {
  const tasks = [0, 3, 7, 8].map((met) => opensLater(met).split(". ")[1]);
  expect(tasks).toEqual([
    "Listen to eight phrases first, then come back.",
    "Listen to five more phrases first, then come back.",
    "Listen to one more phrase first, then come back.",
    "Listen to a few more phrases first, then come back.",
  ]);
  expect([0, 2, 8].map((met) => answersDetail(undefined, met))).toEqual([
    "Opens after eight phrases",
    "Opens after eight phrases. Two done",
    "Free. Pick what it means",
  ]);
});

test("another run says when it asks about the same phrases", () => {
  expect([true, false].map(againLabel)).toEqual(["More answers", "The same phrases again"]);
});
