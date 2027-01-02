import { but, denials, sayingsWithoutPicture, wordPictures } from "./data/word-pictures.ts";
import { lineWords, sameWordKey, type LineWord, type WordedLine } from "./line-words.ts";

/** The name of a Moving Picture. It is the id of the word in its Word Set, where it has one. */
export type WordPicture = (typeof wordPictures)[number][0];

/** One or more words of a line that a Moving Picture shows. */
export interface PicturedWord {
  readonly picture: WordPicture;
  /** Its first syllable in the line, and the one after its last. */
  readonly from: number;
  readonly to: number;
  /**
   * The line says that it is not so, as in "Not spicy, please." The word still means what its picture shows, but the
   * picture contradicts the line, so show it only to somebody who asks for this word alone.
   */
  readonly isDenied: boolean;
}

/** The words of a line that have a Moving Picture, in the order they are said. A line without Word Meanings has none. */
export function picturedWords(line: WordedLine): readonly PicturedWord[] {
  return found(line).map(({ word }) => word);
}

/** The picture that can stand with the whole line, because it shows what the line is about. */
export function pictureOf(line: WordedLine): PicturedWord | undefined {
  const fitting = found(line).filter(({ word }) => !word.isDenied);
  return fitting.toSorted((one, other) => one.rank - other.rank)[0]?.word;
}

interface Found {
  readonly word: PicturedWord;
  readonly rank: number;
}

function found(line: WordedLine): readonly Found[] {
  const words = lineWords(line);
  const sounds = words.map(sameWordKey);
  const all: Found[] = [];
  let at = 0;
  while (at < words.length) {
    const begun = entriesByFirstSound.get(sounds[at]) ?? [];
    const entry = longestOf(begun.filter((one) => standsAt(one, at, words, sounds)));
    const length = entry?.sounds.length ?? 1;
    const said = words.slice(at, at + length);
    const [first, last] = [said[0], said.at(-1)];
    if (entry?.picture !== undefined && first !== undefined && last !== undefined) {
      all.push({
        rank: entry.rank,
        word: {
          picture: entry.picture,
          from: first.from,
          to: last.from + last.syllables.length,
          isDenied: isDenied(sounds, at),
        },
      });
    }
    at += length;
  }
  return all;
}

interface Entry {
  /** Missing for words that take the picture away. */
  readonly picture?: WordPicture;
  readonly sounds: readonly string[];
  readonly meaning?: string;
  readonly rank: number;
}

const entries: readonly Entry[] = [
  ...wordPictures.map(([picture, sounds, meaning], rank) => ({
    picture,
    sounds: sounds.split(" "),
    meaning,
    rank,
  })),
  ...sayingsWithoutPicture.map((sounds) => ({ sounds: sounds.split(" "), rank: 0 })),
];

const entriesByFirstSound: ReadonlyMap<string | undefined, readonly Entry[]> = Map.groupBy(
  entries,
  ({ sounds }) => sounds[0],
);

function standsAt(
  { sounds, meaning }: Entry,
  at: number,
  words: readonly LineWord[],
  said: readonly (string | undefined)[],
): boolean {
  if (!sounds.every((sound, index) => said[at + index] === sound)) return false;
  const meanings = () => words.slice(at, at + sounds.length).map((word) => word.meaning);
  return meaning === undefined || meanings().join(" + ") === meaning;
}

function longestOf(all: readonly Entry[]): Entry | undefined {
  return all.toSorted((one, other) => other.sounds.length - one.sounds.length)[0];
}

/**
 * Looks at the whole line, or at its part before or after "but". So it rather takes away a picture that fits than lets
 * one contradict its line.
 */
function isDenied(sounds: readonly (string | undefined)[], at: number): boolean {
  const start = sounds.lastIndexOf(but, at) + 1;
  const end = sounds.indexOf(but, at);
  return sounds
    .slice(start, end === -1 ? sounds.length : end)
    .some((sound) => sound !== undefined && denials.includes(sound));
}
