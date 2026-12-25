import { numberWords, type PriceItem, type VendorLine } from "@streetthai/content";

/** How the words of a price make its amount. */
export interface NumberSum {
  /** Such as "one hundred + five", or "forty" for a number of one word. */
  readonly parts: string;
  /** The amount as digits, such as "1,200". */
  readonly amount: string;
  /** The full form of a number that was said short. */
  readonly short?: ShortNumber;
}

export interface ShortNumber {
  /** The number as it was said, in Sound Spelling. */
  readonly said: string;
  readonly full: string;
  /** The last word of the full form, which was not said. */
  readonly dropped: "ten" | "hundred";
}

/**
 * Explains a price by the words of its line, or `undefined` when the content gives the line no meanings. The
 * word that a short form drops is taken from the lines of the other `prices`, so that no Thai is written here.
 */
export function numberSum(
  line: VendorLine,
  amount: number,
  prices: readonly PriceItem[],
): NumberSum | undefined {
  const words = numberWords(line);
  if (words.length === 0) return undefined;
  const sum = { parts: partsOf(amount).join(" + "), amount: amount.toLocaleString("en-US") };
  const dropped = droppedWord(words, amount);
  const unit = dropped && findWord(prices, dropped);
  if (dropped === undefined || unit === undefined) return sum;
  const said = soundOf(words);
  const full = `${said}${dropped === "ten" ? "-" : " "}${soundOf([unit])}`;
  return { ...sum, short: { said, full, dropped } };
}

type NumberWord = ReturnType<typeof numberWords>[number];

/** A tens word of one syllable lost its "ten", and a digit after "thousand" in a full amount its "hundred". */
function droppedWord(
  words: readonly NumberWord[],
  amount: number,
): ShortNumber["dropped"] | undefined {
  const last = words.at(-1);
  if (last?.meaning === undefined || words.length < 2) return undefined;
  if (amount > 1000 && amount % 100 === 0 && ones.includes(last.meaning)) return "hundred";
  return tens.slice(1).includes(last.meaning) && last.syllables.length === 1 ? "ten" : undefined;
}

function findWord(prices: readonly PriceItem[], meaning: string): NumberWord | undefined {
  return prices
    .flatMap(({ lines }) => [lines.female, lines.male])
    .flatMap((line) => (line === undefined ? [] : numberWords(line)))
    .find((word) => word.meaning === meaning);
}

function soundOf(words: readonly NumberWord[]): string {
  return words
    .map(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling).join("-"))
    .join(" ");
}

function partsOf(amount: number): readonly string[] {
  const rest = amount % 100;
  return [
    named(ones, Math.floor(amount / 1000), " thousand"),
    named(ones, Math.floor((amount % 1000) / 100), " hundred"),
    ...(rest === 11 ? ["eleven"] : [named(tens, Math.floor(rest / 10)), named(ones, rest % 10)]),
  ].filter((part) => part !== undefined);
}

function named(names: readonly string[], count: number, unit = ""): string | undefined {
  const name = names[count - 1];
  return name && `${name}${unit}`;
}

const ones = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const tens = ["ten", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
