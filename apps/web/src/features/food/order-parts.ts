import { thaiWords, type DishSentence } from "@streetthai/content";

export interface OrderParts {
  /** How many syllables name the dish, or `undefined` when the order cannot be divided there. */
  readonly firstRow: number | undefined;
  /** The Thai of the dish and the Thai of how many, which together are the whole order. */
  readonly thaiRows: readonly [string, string] | undefined;
}

/**
 * An order as the dish and how many: every order ends with a number, a measure word and the polite word.
 */
export function orderParts(sentence: DishSentence): OrderParts {
  const { syllables } = sentence;
  const firstRow = syllables.length - countSyllables;
  if (firstRow < 1 || syllables[firstRow - 1]?.joinsNext === true) return undivided;
  const dishWords = syllables.slice(0, firstRow).filter(({ joinsNext }) => !joinsNext).length;
  const words = thaiWords(sentence).map((pieces) => pieces.join(""));
  if (words.length <= dishWords) return { firstRow, thaiRows: undefined };
  return {
    firstRow,
    thaiRows: [words.slice(0, dishWords).join(""), words.slice(dishWords).join("")],
  };
}

const countSyllables = 3;

const undivided: OrderParts = { firstRow: undefined, thaiRows: undefined };
