import { lineWords, type LineWord, type WordedLine } from "./line-words.ts";

const ones = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const tens = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const units = ["ten", "eleven", "hundred", "thousand", "ten thousand"];
const numberMeanings: ReadonlySet<string> = new Set([...ones, ...tens, ...units]);

/**
 * The words of a price that say its amount, in order, such as "two", "hundred" and "fifty". They are found
 * by their Word Meanings, so a line without them has none. "Baht" is not one of them.
 */
export function numberWords(line: WordedLine): readonly LineWord[] {
  return lineWords(line).filter(
    ({ meaning }) => meaning !== undefined && numberMeanings.has(meaning),
  );
}
