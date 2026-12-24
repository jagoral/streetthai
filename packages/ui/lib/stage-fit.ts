import { soundWidths } from "./sound-widths.ts";
import { phraseSizes } from "./tone-strokes.ts";
import { fitLine, lineWidth, type LineSyllable } from "./word-line.ts";

/** One window the desktop is drawn for, with the room its stage leaves for the words, in px. */
export interface StageWindow {
  readonly name: string;
  readonly width: number;
  readonly room: number;
  /** The room when the two cards are low strips, as they are for a line in two rows. */
  readonly low: number;
  readonly largest: number;
  readonly largestInTwoRows: number;
}

export const stageWindows = [
  { name: "1024x768", width: 568, room: 230, low: 320, largest: 60, largestInTwoRows: 46 },
  { name: "1200x800", width: 670, room: 299, low: 386, largest: 72, largestInTwoRows: 46 },
  { name: "1280x660", width: 750, room: 177, low: 264, largest: 72, largestInTwoRows: 46 },
  { name: "1280x800", width: 750, room: 299, low: 386, largest: 72, largestInTwoRows: 46 },
  { name: "1400x900", width: 856, room: 367, low: 454, largest: 84, largestInTwoRows: 60 },
  { name: "1440x900", width: 896, room: 367, low: 454, largest: 84, largestInTwoRows: 60 },
  { name: "1920x1080", width: 1240, room: 462, low: 568, largest: 112, largestInTwoRows: 88 },
] as const satisfies readonly StageWindow[];

/** Everything that stops a line from being read on the stage of one window. */
export function stageFaults(
  syllables: readonly LineSyllable[],
  stage: StageWindow,
): readonly string[] {
  const one = fitLine({ ...stage, syllables });
  const isOneRow = one.rows.length === 1;
  const { rows, height } = isOneRow ? one : fitLine({ ...stage, syllables, room: stage.low });
  const starts = rows.map(({ from }) => from);
  const ends = rows.map(({ to }) => to);
  return [
    rows.length > 2 && "more than two rows",
    height > (isOneRow ? stage.room : stage.low) && "too tall",
    String([...starts, syllables.length]) !== String([0, ...ends]) && "a syllable is missing",
    rows.some(({ size }) => size.word < smallestReadable) && "too small",
    rows.some(({ to }) => syllables[to - 1]?.joinsNext) && "a word is broken",
    rows.some(
      ({ from, to, size }) => lineWidth(syllables.slice(from, to)) * size.word > stage.width,
    ) && "too wide",
  ].filter((fault) => typeof fault === "string");
}

/**
 * Everything that stops a line from being drawn anywhere: a letter whose width is unknown, and a word
 * wider than a row of a 360px phone at the smallest phrase size.
 */
export function lineFaults(syllables: readonly LineSyllable[]): readonly string[] {
  const letters = syllables.flatMap(
    ({ soundSpelling }) => soundSpelling.normalize("NFC").match(/\P{M}\p{M}*/gu) ?? [],
  );
  const unknown = [...new Set(letters)].filter((letter) => !soundWidths.has(letter));
  const wide = wordsOf(syllables).filter(
    (word) => lineWidth(word) * phraseSizes.list.word > phoneRow,
  );
  return [
    ...unknown.map((letter) => `the letter "${letter}" has no known width`),
    ...wide.map(
      (word) =>
        `"${word.map(({ soundSpelling }) => soundSpelling).join("-")}" is wider than a phone row`,
    ),
  ];
}

const smallestReadable = 28;
const phoneRow = 312;

function wordsOf(syllables: readonly LineSyllable[]): readonly (readonly LineSyllable[])[] {
  const words: LineSyllable[][] = [];
  for (const [index, syllable] of syllables.entries()) {
    if (syllables[index - 1]?.joinsNext === true) words.at(-1)?.push(syllable);
    else words.push([syllable]);
  }
  return words;
}
