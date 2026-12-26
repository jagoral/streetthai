import type { ToyStreet } from "./toy-street.ts";
import type { LineId, Quality, ToyId } from "./two-words-library.ts";

/** Somebody in the street says a sentence, and the learner shows with the street what they have understood. */
export interface Wish {
  readonly line: LineId;
  /** What is said when the wish comes true. */
  readonly thanks: LineId;
  readonly speaker: ToyId;
  /** Any of these makes it come true. The first is what the ball shows. */
  readonly answers: readonly [Answer, ...Answer[]];
  /** Makes the street need the wish, and shows with it what the sentence is about. */
  prepare(street: ToyStreet): void;
  /** What the speaker does when it has come true. */
  enjoy?(street: ToyStreet, by: ToyId): void;
}

export interface Answer {
  readonly toy: ToyId;
  readonly quality: Quality;
}

/** Every wish comes twice: first the street shows what is meant, and later the sentence is all there is. */
export function wishAt(index: number): Wish | undefined {
  const wish = wishes[index % wishes.length];
  if (wish === undefined || index >= wishes.length * 2) return undefined;
  if (index < wishes.length) return wish;
  const { recall } = wish;
  return recall === undefined ? wish : { ...wish, prepare: recall };
}

export function comesTrue({ answers }: Wish, toy: ToyId, quality: Quality): boolean {
  return answers.some((answer) => answer.toy === toy && answer.quality === quality);
}

interface StreetWish extends Wish {
  /** Prepares the second time, without the picture that gives the meaning away. */
  recall?(street: ToyStreet): void;
}

const wishes: readonly StreetWish[] = [
  {
    line: "so-hot-today",
    thanks: "nice-and-cool",
    speaker: "cat",
    answers: [{ toy: "sun", quality: "small" }],
    prepare(street) {
      street.calm("shirt");
      street.calm("sun");
      street.calm("cat");
      street.put("sun", "big");
      street.watch("cat");
    },
    recall(street) {
      street.calm("shirt");
      street.calm("sun");
      street.calm("cat");
      street.watch("cat");
    },
  },
  {
    line: "drive-slower",
    thanks: "thank-you",
    speaker: "tuktuk",
    answers: [{ toy: "tuktuk", quality: "slow" }],
    prepare(street) {
      street.calm("sun");
      street.calm("tuktuk");
      street.put("tuktuk", "long");
      street.put("tuktuk", "fast");
      street.watch("tuktuk");
    },
  },
  {
    line: "get-past",
    thanks: "thank-you-so-much",
    speaker: "dog",
    answers: [
      { toy: "elephant", quality: "small" },
      { toy: "elephant", quality: "light" },
      { toy: "elephant", quality: "fast" },
    ],
    prepare(street) {
      driveHome(street);
      street.calm("dog");
      street.calm("elephant");
      street.put("elephant", "big");
      street.walk("dog", 215);
      street.watch("elephant", 330);
    },
    recall(street) {
      driveHome(street);
      street.calm("dog");
      street.calm("elephant");
      street.walk("dog", 360);
      street.watch("elephant", 400);
    },
    enjoy: (street) => street.walk("dog", 610),
  },
  {
    line: "not-yet-hungry",
    thanks: "so-full",
    speaker: "dog",
    answers: [
      { toy: "mango", quality: "big" },
      { toy: "banana", quality: "big" },
      { toy: "mango", quality: "heavy" },
      { toy: "banana", quality: "heavy" },
      { toy: "mango", quality: "long" },
      { toy: "banana", quality: "long" },
    ],
    prepare(street) {
      street.calm("dog");
      street.calm("mango");
      street.calm("banana");
      street.walk("dog", 262);
      street.watch("mango", 235);
    },
    enjoy(street, by) {
      street.calm(by);
      street.put(by, "small");
      street.put("dog", "heavy");
      street.watch("dog");
    },
  },
  {
    line: "have-a-bigger-one",
    thanks: "thats-right",
    speaker: "elephant",
    answers: [{ toy: "shirt", quality: "big" }],
    prepare(street) {
      tidyUp(street);
      street.calm("elephant");
      street.calm("shirt");
      street.put("shirt", "small");
      street.walk("elephant", 150);
      street.watch("shirt", 95);
    },
    recall(street) {
      street.calm("elephant");
      street.calm("shirt");
      street.walk("elephant", 150);
      street.watch("shirt", 95);
    },
  },
  {
    line: "help-me",
    thanks: "thank-you-so-much",
    speaker: "cat",
    answers: [{ toy: "cat", quality: "heavy" }],
    prepare(street) {
      street.calm("shirt");
      street.calm("cat");
      street.put("cat", "light");
      street.watch("cat");
    },
  },
];

function tidyUp(street: ToyStreet): void {
  for (const id of ["dog", "mango", "banana"] as const) street.calm(id);
}

function driveHome(street: ToyStreet): void {
  street.calm("tuktuk");
  street.walk("tuktuk", 82);
}
