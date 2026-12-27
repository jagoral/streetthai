import {
  setsOfPairs,
  type SpecialLetter,
  type Syllable,
  type WholeWordSet,
  type WordSetSummary,
} from "@streetthai/content";
import { lineWidth, phraseSizes, spokenWords, type Tone } from "@streetthai/ui";
import type { ListAccess } from "../../billing/last-access.ts";
import { spokenTones } from "../../lib/spoken-tones.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { swatches } from "./swatches.ts";

/** What the screens call all Word Sets together. */
export const wordsTitle = "Words";

/** The name of the list of Word Sets, for its scroll and the way back to it. */
export const wordsList = "words";

/** The name of the list of words of one set. */
export function wordsOf(setId: string): string {
  return `words/${setId}`;
}

/** "11 words" */
export function countSetWords({ wordCount }: Pick<WordSetSummary, "wordCount">): string {
  return `${wordCount} ${wordCount === 1 ? "word" : "words"}`;
}

/**
 * How many words stand in the first of two columns. Where the words are pairs, no pair is parted, and no group
 * is. The first column gets the shorter part of the groups, because its first word stands open.
 */
export function rowsInTwoColumns(set: Pick<WholeWordSet, "id" | "words">): number {
  const half = Math.ceil(set.words.length / 2);
  if (startsOpen(set.id)) {
    const starts = groupsOf(set).map(({ from }) => from);
    return starts.findLast((from) => from > 0 && from <= half) ?? half;
  }
  return setsOfPairs.includes(set.id) ? half + (half % 2) : half;
}

/** "1 set" or "6 sets", and with a name "6 word sets". */
export function countSets(sets: readonly unknown[], name = "set"): string {
  return `${sets.length} ${name}${sets.length === 1 ? "" : "s"}`;
}

/** "34 sets, 7 free". How many are free matters only to a Learner who may lack the Thailand Pass. */
export function countSetsAndFree(
  sets: readonly Pick<WordSetSummary, "access">[],
  access: ListAccess | undefined,
): string {
  const count = countSets(sets);
  const free = sets.filter((set) => set.access === "free").length;
  const isMixed = free > 0 && free < sets.length;
  return isMixed && access?.hasPaidAccess !== true ? `${count}, ${free} free` : count;
}

/**
 * The row at the end of a set. It names the word that the phrase says, when there is one. The note in brackets
 * after a word, as in "bottle (of a drink)", is only for the list.
 */
export function closingTitle({
  words,
  saidWordId,
}: Pick<WholeWordSet, "words" | "saidWordId">): string {
  const said = words.find(({ id }) => id === saidWordId);
  if (said === undefined) return "A phrase for these words";
  return `Use “${said.meaning.replace(/ \([^()]*\)$/, "")}” in a phrase`;
}

/** Whether the open row of a word shows how people use it. Those lines take the place of the phrase at the end. */
export function hasVerbUses(setId: string): boolean {
  return verbSets.has(setId);
}

/** Whether the first word stands open from the start, so that its lines show at once what a tap brings. */
export function startsOpen(setId: string): boolean {
  return groupsOfSets.has(setId);
}

/** Whether a Word Meaning stands under each word of the lines of a set. */
export function glossesLines(setId: string): boolean {
  return groupsOfSets.has(setId);
}

export interface WordGroup {
  /** What the words of the group have in common. A set without groups has one, and it has no name. */
  readonly title: string | undefined;
  /** The place of its first word in the set. */
  readonly from: number;
  /** The place after its last word. */
  readonly to: number;
}

/** The groups that the words of a set stand in, in the order of the set. A group without a word is not there. */
export function groupsOf({ id, words }: Pick<WholeWordSet, "id" | "words">): readonly WordGroup[] {
  const named = (groupsOfSets.get(id) ?? []).flatMap(({ title, first }) => {
    const from = words.findIndex((word) => word.id === first);
    return from === -1 ? [] : [{ title, from }];
  });
  const starts = named[0]?.from === 0 ? named : [{ title: undefined, from: 0 }, ...named];
  return starts.map((group, index) => ({ ...group, to: starts[index + 1]?.from ?? words.length }));
}

/** Whether the set says what its strokes and colours mean before its own note. */
export function explainsStrokes(setId: string): boolean {
  return setsThatExplain.has(setId);
}

/** Whether the word is one of the pair that differs only by its tone, near and far. */
export function isToneTwin(id: string): boolean {
  return toneTwins.has(id);
}

/** What a screen reader says for a word: its English, then each syllable with its tone. */
export function rowLabel(meaning: string, syllables: readonly Syllable[]): string {
  return `${meaning}, ${spokenTones(syllables)}`;
}

/** The letters with commas between them, and "and" before the last one. */
export function letterParts(letters: readonly SpecialLetter[]): readonly LetterPart[] {
  return letters.map((letter, index) => ({
    letter,
    before: index === 0 ? "" : index === letters.length - 1 ? " and " : ", ",
  }));
}

export interface LetterPart {
  readonly letter: SpecialLetter;
  readonly before: string;
}

/**
 * The note of a set in parts. Every syllable of Sound Spelling has its tone, which its mark says. One without
 * a mark is a mid tone when a hyphen joins it to Sound Spelling, or when it is one of `midSyllables`. Some of
 * those are English words too (pan, gin), so a test names every note that says them.
 */
export function noteParts(note: string): readonly NotePart[] {
  const texts = note.split(/([\p{L}\p{M}]+)/u);
  return texts.flatMap((text, index): readonly NotePart[] => {
    if (text === "") return [];
    const joined =
      (texts[index - 1] === "-" && hasMark(texts[index - 2])) ||
      (texts[index + 1] === "-" && hasMark(texts[index + 2]));
    const tone = markOf(text) ?? (joined || midSyllables.has(text) ? "mid" : undefined);
    return [tone === undefined ? { text } : { text, tone }];
  });
}

/** A word joiner after the hyphen between two syllables, so that no line ends inside a Thai word. */
export function keepWordWhole(text: string): string {
  return text === "-" ? "-\u2060" : text;
}

/** Whether the part is the space between two Thai words that are said together, so that no line ends there. */
export function isInsideThai(parts: readonly NotePart[], index: number): boolean {
  return (
    parts[index]?.text === " " &&
    parts[index - 1]?.tone !== undefined &&
    parts[index + 1]?.tone !== undefined
  );
}

export interface NotePart {
  readonly text: string;
  readonly tone?: Tone;
}

/** Whether the English and the Thai of every word stand side by side, because each Thai word fits its lane. */
export function hasLanes(cards: readonly RowCard[]): boolean {
  const lane = cards.some(({ id }) => id in swatches) ? narrowLanes.swatch : narrowLanes.plain;
  const words = cards.flatMap(({ lines }) =>
    [lines.male, lines.female].flatMap(({ syllables }) => spokenWords(syllables)),
  );
  return words.every((word) => lineWidth(word) * phraseSizes.list.word <= lane);
}

/** The room for one Thai word on a phone 360 px wide, in px. */
const narrowLanes = { plain: 196, swatch: 160 };

/** The Thai syllables without a tone mark that a note says as a word of their own. */
const midSyllables: ReadonlySet<string> = new Set(
  "bai bpai bpen chaam dii dtua gin glai kruu lung maa pan wan yen".split(" "),
);

const toneMarks: readonly (readonly [mark: string, tone: Tone])[] = [
  ["\u0300", "low"],
  ["\u0302", "falling"],
  ["\u0301", "high"],
  ["\u030C", "rising"],
];

/** A syllable has one group of vowels, so “café” is no Sound Spelling. */
const consonants = /[^aeiouɛɔəʉ\p{M}]+/iu;

function markOf(syllable: string): Tone | undefined {
  const letters = syllable.normalize("NFD");
  if (letters.split(consonants).filter((vowels) => vowels !== "").length > 1) return undefined;
  return toneMarks.find(([mark]) => letters.includes(mark))?.[1];
}

function hasMark(text: string | undefined): boolean {
  return text !== undefined && markOf(text) !== undefined;
}

const setsThatExplain: ReadonlySet<string> = new Set([
  "everyday-actions",
  "opposites",
  "free-time-activities",
]);

const toneTwins: ReadonlySet<string> = new Set(["word-is-near", "word-is-far"]);

const verbSets: ReadonlySet<string> = new Set(["everyday-actions", "free-time-activities"]);

/** The groups of a set, each by its first word. */
const groupsOfSets: ReadonlyMap<string, readonly { title: string; first: string }[]> = new Map([
  [
    "free-time-activities",
    [
      { title: "Going out", first: "word-go-to-the-sea" },
      { title: "Music and films", first: "word-listening-to-music" },
      { title: "Sport", first: "word-football" },
      { title: "Games, cooking, books and photos", first: "word-play-games" },
    ],
  ],
]);
