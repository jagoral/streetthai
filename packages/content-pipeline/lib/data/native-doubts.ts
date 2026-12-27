/** An approved item that a reader still doubts, with what the native speaker should decide. */
export interface NativeDoubt {
  readonly id: string;
  readonly doubt: string;
}

const casualI =
  "The reply uses the casual word for I or me with the polite ending. One reader finds this normal between friends, another says that it clashes for a man. What would a man say here?";

/** Each of these stays on the native speaker's list, even when the sample would leave it out. */
export const nativeDoubts: readonly NativeDoubt[] = [
  {
    id: "baht-1200",
    doubt:
      "The blind reviewer finds the opening of the line too written for a gym worker who tells a customer the price.",
  },
  {
    id: "word-i",
    doubt:
      "Two readers say that women seldom use this word for I with strangers. They leave it out, or say their nickname.",
  },
  {
    id: "word-orange-juice",
    doubt: "The same word is also the vinegar on a noodle table.",
  },
  {
    id: "word-breakfast",
    doubt: "Hotels often write a more formal word on the breakfast card.",
  },
  { id: "dont-like-this-colour", doubt: casualI },
  { id: "this-is-a-present", doubt: casualI },
  { id: "dont-think-so", doubt: casualI },
  { id: "not-very-good", doubt: casualI },
  { id: "its-easy", doubt: casualI },
  { id: "hotter-than-yesterday", doubt: casualI },
  { id: "like-rainy-season", doubt: casualI },
];
