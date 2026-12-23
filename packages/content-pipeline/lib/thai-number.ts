import type { PriceBrief } from "./briefs.ts";
import {
  digitWords,
  finalOneWord,
  hundredWord,
  numeralWords,
  spokenOneWord,
  tenWord,
  thousandWord,
  twentyWord,
} from "./data/numerals.ts";

/**
 * Every accepted way to say a price from 1 to 9,999 baht. A full 150 may drop its leading "one", but
 * 105 may not, because "hundred five" is the short form of 150. `short` drops the last unit word of an
 * amount with two leading digits (1,200 as "thousand two"), which full readings never do.
 */
export function numberReadings(amount: number, reading: PriceBrief["reading"]): readonly string[] {
  if (reading === "full") {
    const full = fullReading(amount);
    const canDropOne = amount > 100 && amount < 200 && amount % 100 >= 10;
    return canDropOne ? [full, full.replace(digit(1), "")] : [full];
  }
  const unit = amount >= 1000 ? 1000 : 100;
  const word = unit === 1000 ? thousandWord : hundredWord;
  const lead = Math.floor(amount / unit);
  const next = (amount % unit) / (unit / 10);
  if (next === 0) return [`${word}${digitWords[1]}`, `${word}${spokenOneWord}`];
  const nextWord = unit === 100 && next === 2 ? twentyWord : digit(next);
  return [`${lead === 1 ? "" : digit(lead)}${word}${nextWord}`];
}

/** Whether a word is made only of number words, such as "forty" or "two hundred". */
export function isNumeral(word: string): boolean {
  return numeralPattern.test(word);
}

function fullReading(amount: number): string {
  const thousands = Math.floor(amount / 1000);
  const hundreds = Math.floor(amount / 100) % 10;
  const tens = Math.floor(amount / 10) % 10;
  const ones = amount % 10;
  return [
    thousands > 0 ? `${digit(thousands)}${thousandWord}` : "",
    hundreds > 0 ? `${digit(hundreds)}${hundredWord}` : "",
    tens === 0 ? "" : `${tens === 1 ? "" : tens === 2 ? twentyWord : digit(tens)}${tenWord}`,
    ones === 1 && amount > 10 ? finalOneWord : digit(ones),
  ].join("");
}

function digit(value: number): string {
  return digitWords[value] ?? "";
}

const numeralPattern = new RegExp(`^(?:${numeralWords.join("|")})+$`, "u");
