import { numberWords, type PriceItem, type VendorLine } from "@streetthai/content";

/** How the words of a price make its amount. */
export interface NumberSum {
  /** Such as "one hundred + five", or "four × ten" for a number of one word. */
  readonly parts: string;
  /** Whether one word says the whole number, as "twenty" does, so that there is nothing to work out. */
  readonly isPlain: boolean;
  /** The amount as digits, such as "1,200". */
  readonly amount: string;
  /** What a Learner could take for another amount. */
  readonly note?: NumberNote;
}

/** Why the words of a price mean this amount and no other one. `said` is the number in Sound Spelling. */
export type NumberNote =
  /** The last word of the full form was not said. */
  | { kind: "short"; said: string; full: string; dropped: "ten" | "hundred" }
  /** "Hundred, one" for 100. */
  | { kind: "one-after"; said: string; notAmount: string }
  /**
   * "One, hundred, five" for 105. It states only what this price is and gives no rule, because "one" in front
   * does not always mean that nothing was dropped: "one thousand five" can be 1,500.
   */
  | { kind: "just-ones"; said: string; last: string; meaning: string; notAmount: string };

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
  const product = timesTen(amount);
  const sum = {
    parts: product ?? partsOf(amount).join(" + "),
    isPlain: words.length === 1 && product === undefined,
    amount: digitsOf(amount),
  };
  const note = noteOf(words, amount, prices);
  return note === undefined ? sum : { ...sum, note };
}

function noteOf(
  words: readonly NumberWord[],
  amount: number,
  prices: readonly PriceItem[],
): NumberNote | undefined {
  const said = soundOf(words);
  const [first, last] = [words[0]?.meaning, words.at(-1)?.meaning];
  if (amount === 100 && first === "hundred" && last === "one") {
    return { kind: "one-after", said, notAmount: digitsOf(101) };
  }
  if (amount > 100 && amount < 200 && amount % 100 < 10 && first === "one" && last) {
    return {
      kind: "just-ones",
      said,
      last: soundOf(words.slice(-1)),
      meaning: last,
      notAmount: digitsOf(100 + (amount % 10) * 10),
    };
  }
  const dropped = droppedWord(words, amount);
  const unit = dropped && findWord(prices, dropped);
  if (dropped === undefined || unit === undefined) return undefined;
  const full = `${said}${dropped === "ten" ? "-" : " "}${soundOf([unit])}`;
  return { kind: "short", said, full, dropped };
}

function digitsOf(amount: number): string {
  return amount.toLocaleString("en-US");
}

type NumberWord = ReturnType<typeof numberWords>[number];

/** A tens word of one syllable lost its "ten", and a digit after "thousand" in a full amount its "hundred". */
function droppedWord(words: readonly NumberWord[], amount: number): "ten" | "hundred" | undefined {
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

/** "Four × ten" for 40, as Thai says every full ten from thirty on. */
function timesTen(amount: number): string | undefined {
  const count = amount / 10;
  const name = count >= 3 && count <= 9 ? ones[count - 1] : undefined;
  return name && `${name} × ten`;
}

function named(names: readonly string[], count: number, unit = ""): string | undefined {
  const name = names[count - 1];
  return name && `${name}${unit}`;
}

const ones = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const tens = ["ten", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
