import type { SpecialLetter, Syllable, WordSetSummary } from "@streetthai/content";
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
export function countSetWords({ words }: Pick<WordSetSummary, "words">): string {
  return `${words.length} ${words.length === 1 ? "word" : "words"}`;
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

/** The row at the end of a set. It names the word that the phrase says, when there is one. */
export function closingTitle({ words, saidWordId }: WordSetSummary): string {
  const said = words.find(({ id }) => id === saidWordId);
  return `Use ${said === undefined ? "a word" : `“${said.meaning}”`} in a phrase`;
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
 * The note of a set in parts. A part has a tone when it is Sound Spelling, which is a word of one syllable
 * that a line of this set says.
 */
export function noteParts(note: string, cards: readonly RowCard[]): readonly NotePart[] {
  const tones = new Map(
    cards
      .flatMap(({ lines }) => spokenWords(lines.male.syllables))
      .flatMap(([first, ...more]) =>
        first === undefined || more.length > 0 ? [] : [[first.soundSpelling, first.tone] as const],
      ),
  );
  return note.split(/([\p{L}\p{M}]+)/u).flatMap((text): readonly NotePart[] => {
    if (text === "") return [];
    const tone = tones.get(text);
    return [tone === undefined ? { text } : { text, tone }];
  });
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
