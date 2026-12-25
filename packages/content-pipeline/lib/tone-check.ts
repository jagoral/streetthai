import { thaiSyllables, type Syllable } from "@streetthai/content";
import type { Tone } from "@streetthai/ui";
import { repeatMark } from "./data/thai-rules.ts";
import { cardLines, type LibraryCard } from "./map-lines.ts";
import {
  aConsonant,
  consonantClasses,
  fixedToneExceptions,
  followingConsonants,
  leadingVowel,
  markedTones,
  openTones,
  toneMarks,
  type ConsonantClass,
  type ToneException,
} from "./data/tone-rules.ts";

/** A syllable whose Sound Spelling says another tone than its Thai letters do. */
export interface ToneMismatch {
  /** The Thai of the whole word, and of the syllable in it. */
  readonly word: string;
  readonly syllable: string;
  readonly written: Tone;
  readonly derived: Tone;
}

/** What the tone check reads of a line. */
export interface ToneLine {
  readonly thai: string;
  readonly syllables: readonly Syllable[];
}

/**
 * Derives every tone of a line from its Thai letters and returns those the Sound Spelling contradicts.
 * It trusts the Sound Spelling for where a syllable ends and how long its vowel is, so it finds wrong
 * tones and not every wrong vowel length. A word in `exceptions` passes with the tones given there. A
 * word of `fixedToneExceptions` among them passes with no others, not even with those its letters give.
 */
export function toneMismatches(
  line: ToneLine,
  exceptions: readonly ToneException[] = fixedToneExceptions,
): readonly ToneMismatch[] {
  return wordsOf(line).flatMap((word) => {
    const isException = exceptions.some(
      (exception) =>
        exception.word === word.thai &&
        exception.tones.join(" ") === word.syllables.map(({ written }) => written).join(" "),
    );
    if (isException) return [];
    const fixed = fixedToneExceptions.find(
      (exception) => exception.word === word.thai && exceptions.includes(exception),
    );
    return word.syllables
      .map((said, index) => ({ ...said, derived: fixed?.tones[index] ?? said.derived }))
      .filter(({ written, derived }) => written !== derived);
  });
}

/** The mismatches of every line of one card, each once although both voices say it. */
export function cardToneMismatches(
  card: LibraryCard,
  exceptions: readonly ToneException[] = fixedToneExceptions,
): readonly ToneMismatch[] {
  const found = new Map(
    cardLines(card)
      .flatMap(({ line }) => toneMismatches(line, exceptions))
      .map((mismatch) => [JSON.stringify(mismatch), mismatch]),
  );
  return [...found.values()];
}

/** The words of a card that are said with other tones than their letters give, as exceptions. */
export function wordsWithOtherTones(card: LibraryCard): readonly ToneException[] {
  const found = new Map(
    cardLines(card)
      .flatMap(({ line }) => wordsOf(line))
      .filter(({ syllables }) => syllables.some(({ written, derived }) => written !== derived))
      .map(({ thai, syllables }) => ({
        word: thai,
        tones: syllables.map(({ written }) => written),
      }))
      .map((exception) => [JSON.stringify(exception), exception]),
  );
  return [...found.values()].filter(
    ({ word }) => !fixedToneExceptions.some((exception) => exception.word === word),
  );
}

interface CheckedWord {
  readonly thai: string;
  readonly syllables: readonly ToneMismatch[];
}

interface SaidSyllable extends Pick<ToneMismatch, "syllable" | "written" | "derived"> {
  readonly from: number;
  readonly to: number;
}

function wordsOf({ thai, syllables }: ToneLine): readonly CheckedWord[] {
  const spans = thaiSyllables(thai, syllables);
  const words: SaidSyllable[][] = [];
  let repeated: Tone = "mid";
  let before: string | undefined;
  for (const [index, { soundSpelling, tone, joinsNext }] of syllables.entries()) {
    const { from, to } = spans[index] ?? { from: 0, to: 0 };
    const letters = thai.slice(from, to);
    const derived: Tone =
      letters === repeatMark ? repeated : derivedTone(letters, soundSpelling, before);
    repeated = derived;
    const said = {
      syllable: letters,
      written: tone,
      derived,
      from,
      to,
    };
    if (syllables[index - 1]?.joinsNext === true) words.at(-1)?.push(said);
    else words.push([said]);
    before = joinsNext && isUnwrittenA.test(soundSpelling.normalize("NFD")) ? letters : undefined;
  }
  return words.map((said) => {
    const word = thai.slice(said[0]?.from, said.at(-1)?.to);
    return {
      thai: word,
      syllables: said.map(({ syllable, written, derived }) => ({
        word,
        syllable,
        written,
        derived,
      })),
    };
  });
}

function derivedTone(letters: string, soundSpelling: string, before: string | undefined): Tone {
  const consonantClass = classOf(letters, before);
  if (letters.includes(toneMarks.tri)) return "high";
  if (letters.includes(toneMarks.chattawa)) return "rising";
  if (letters.includes(toneMarks.ek)) return markedTones.ek[consonantClass];
  if (letters.includes(toneMarks.tho)) return markedTones.tho[consonantClass];
  const spelling = soundSpelling.normalize("NFD").replaceAll(/\p{M}/gu, "");
  if (!isStopped.test(spelling)) return openTones[consonantClass];
  if (consonantClass !== "low") return "low";
  return hasLongVowel.test(spelling) ? "falling" : "high";
}

function classOf(letters: string, before: string | undefined): ConsonantClass {
  const opening = letters.replace(leadingVowel, "").charAt(0);
  const consonantBefore = before?.replace(leadingVowel, "") ?? "";
  if (aConsonant.test(consonantBefore) && followingConsonants.includes(opening)) {
    return classOfConsonant(consonantBefore);
  }
  return classOfConsonant(opening);
}

function classOfConsonant(consonant: string): ConsonantClass {
  if (consonantClasses.mid.includes(consonant)) return "mid";
  return consonantClasses.high.includes(consonant) ? "high" : "low";
}

/** The sound of a consonant said with an unwritten `a`, such as the first syllable of ตลาด. */
const isUnwrittenA = /^[^aiʉueɛoɔə]*a\p{M}?$/u;
const isStopped = /(?:[ptk]|(?:^|[^aiʉueɛoɔə])[aiʉueɛoɔə])$/u;
const hasLongVowel = /([aiʉueɛoɔə])\1|ia|ʉa|ua/u;
