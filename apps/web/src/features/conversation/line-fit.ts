import {
  lineJoinGap,
  lineSize,
  lineWordGap,
  soundWidth,
  type PhraseSize,
  type Tone,
} from "@streetthai/ui";
import type { Choices } from "./conversation-places.ts";
import { gapHint, ownWord } from "./conversation-copy.ts";
import type { ConversationStep, StepWord } from "./conversation-steps.ts";

/** Where every part of a line stands, in px from its top left. */
export interface FittedConversationLine {
  readonly size: PhraseSize;
  readonly words: readonly PlacedWord[];
  /** The strokes in the order they are said. */
  readonly strokes: readonly PlacedStroke[];
  readonly meaningTop: number;
  readonly width: number;
  readonly height: number;
  readonly rows: number;
}

export interface PlacedWord {
  readonly word: StepWord;
  /** What stands in the gap, and `undefined` for a word that the recording says. */
  readonly own: string | undefined;
  /** How many rows of letters a name takes that is wider than the page. */
  readonly letterRows: number;
  readonly meaning: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

export interface PlacedStroke {
  /** The place of its word in the line. */
  readonly word: number;
  /** A stroke of a gap has no tone. Under a word that the Learner wrote it only keeps the way of the ball. */
  readonly tone: Tone | undefined;
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

/** What the page gives a line. All lengths are in px. */
export interface LineRoom {
  readonly width: number;
  readonly largest: number;
  readonly largestInTwoRows: number;
  /** Below this size of the words the line takes two rows. */
  readonly smallest: number;
  /** When two rows would need smaller words than this, the line takes as many rows as it needs. */
  readonly least: number;
  /** The height of a row of meanings, and 0 where a line shows none. */
  readonly meaningHeight: number;
}

export interface TextRuler {
  /** The width of a meaning, in px. */
  meaning(text: string): number;
  /** The width of a name that the Learner wrote, in em. */
  own(text: string): number;
}

/**
 * Sets a line as large as it fits on one row, or on two where one would make the words too small. On a
 * narrow page, as with text at 200 %, it takes as many rows as it needs. It breaks only between words.
 */
export function fitConversationLine(
  { key, words }: ConversationStep,
  { choices, isOpen }: LineState,
  room: LineRoom,
  ruler: TextRuler,
): FittedConversationLine {
  const widest = room.width / leastInRows;
  const parts = words.map((word): Part => {
    const isOwn = isOpen && word.isGap;
    const written = isOwn ? ownWord(key, choices) : "";
    const own = written === "" ? undefined : written;
    const meaning = isOwn ? gapHint(key) : word.meaning;
    return {
      word,
      isOwn,
      own,
      meaning,
      em: own === undefined ? emOf(word) : Math.min(widest, Math.max(leastName, ruler.own(own))),
      letterRows:
        own !== undefined && ruler.own(own) > widest
          ? Math.ceil(ruler.own(own) / (widest - widestLetter))
          : 1,
      meaningWidth: room.meaningHeight === 0 ? 0 : ruler.meaning(meaning),
    };
  });
  const { word: letters, breaks } = cutOf(parts, room);
  const size = lineSize(letters);
  const rowHeight = size.rowHeight + room.meaningHeight;
  const rows = breaks.length - 1;
  const placed: PlacedWord[] = [];
  const strokes: PlacedStroke[] = [];
  let width = 0;
  let extra = 0;
  for (let row = 0; row < rows; row += 1) {
    let x = 0;
    const inRow = parts.slice(breaks[row], breaks[row + 1]);
    extra += (Math.max(...inRow.map(({ letterRows }) => letterRows)) - 1) * size.wordLineHeight;
    for (let at = breaks[row] ?? 0; at < (breaks[row + 1] ?? 0); at += 1) {
      const part = parts[at];
      if (part === undefined) continue;
      const { word, own, letterRows, meaning, em, meaningWidth } = part;
      const y = row * (rowHeight + rowGap) + extra;
      placed.push({ word, own, letterRows, meaning, x, y, width: em * letters });
      strokes.push(
        ...strokesOf(part, letters).map((stroke) => ({
          ...stroke,
          word: at,
          x: x + stroke.x,
          y: y + size.strokesTop,
        })),
      );
      width = Math.max(width, x + Math.max(em * letters, meaningWidth));
      x += advance(part, letters);
    }
  }
  return {
    size,
    words: placed,
    strokes,
    meaningTop: size.rowHeight + (room.meaningHeight > 30 ? 6 : 2),
    width,
    height: rowHeight * rows + rowGap * (rows - 1) + extra,
    rows,
  };
}

/**
 * One straight grey stroke in the place of a line that the Learner has to understand by ear. It has the same
 * size for every line, so it shows neither a tone nor how many syllables there are.
 */
export function plainConversationLine(
  { words: [first] }: ConversationStep,
  room: LineRoom,
): FittedConversationLine {
  const size = lineSize(Math.min(room.largest, plainLetters));
  const width = Math.min(room.width, plainWidth);
  const place = { x: 0, y: 0, width };
  return {
    size,
    words:
      first === undefined
        ? []
        : [{ ...place, word: first, own: undefined, letterRows: 1, meaning: "" }],
    strokes: [{ ...place, word: 0, tone: undefined, y: size.strokesTop }],
    meaningTop: size.rowHeight,
    width,
    height: size.rowHeight,
    rows: 1,
  };
}

export interface LineState {
  readonly choices: Choices;
  readonly isOpen: boolean;
}

/** The widths before the fonts are there, and in the page from the server. */
export const roughRuler: TextRuler = {
  meaning: (text) => text.length * 7.5,
  own: (text) => text.length * 0.6,
};

const plainLetters = 44;
const plainWidth = 560;
const rowGap = 14;
const meaningGap = 12;
const leastName = 1.6;
const leastWord = 12;
const leastInRows = 14;
/** The space that may stay empty at the end of a row of a long name, in em. */
const widestLetter = 1.4;

interface Part {
  readonly word: StepWord;
  readonly isOwn: boolean;
  readonly own: string | undefined;
  readonly letterRows: number;
  readonly meaning: string;
  readonly em: number;
  readonly meaningWidth: number;
}

interface Cut {
  readonly word: number;
  /** The first word of every row, and the number of words at the end. */
  readonly breaks: readonly number[];
}

function emOf({ syllables }: StepWord): number {
  return syllables.reduce(
    (total, { soundSpelling, joinsNext }) =>
      total + soundWidth(soundSpelling) + (joinsNext ? lineJoinGap : 0),
    0,
  );
}

function strokesOf({ word, isOwn, em }: Part, letters: number) {
  if (isOwn) return [{ tone: undefined, x: 0, width: em * letters }];
  let x = 0;
  return word.syllables.map(({ soundSpelling, tone, joinsNext }) => {
    const width = soundWidth(soundSpelling) * letters;
    const stroke = { tone, x, width };
    x += width + (joinsNext ? lineJoinGap * letters : 0);
    return stroke;
  });
}

function advance({ em, meaningWidth }: Part, letters: number): number {
  return Math.max((em + lineWordGap) * letters, meaningWidth + meaningGap);
}

function span(parts: readonly Part[], letters: number): number {
  return parts.reduce((total, part, index) => {
    const isLast = index === parts.length - 1;
    return (
      total + (isLast ? Math.max(part.em * letters, part.meaningWidth) : advance(part, letters))
    );
  }, 0);
}

function largestFor(parts: readonly Part[], largest: number, width: number): number {
  let letters = Math.floor(largest);
  while (letters > leastWord && span(parts, letters) > width) letters -= 1;
  return letters;
}

function cutOf(parts: readonly Part[], room: LineRoom): Cut {
  const cut = fitted(parts, room);
  return cut.word < room.least ? wrapped(parts, room) : cut;
}

function fitted(parts: readonly Part[], room: LineRoom): Cut {
  const oneRow = largestFor(parts, room.largest, room.width);
  const whole = { word: oneRow, breaks: [0, parts.length] };
  if (oneRow >= room.smallest || parts.length < 3) return whole;
  const cuts = parts.slice(1).map((_part, index) => {
    const at = index + 1;
    const [first, second] = [parts.slice(0, at), parts.slice(at)];
    const most = Math.min(room.largest, room.largestInTwoRows);
    const word = Math.min(
      largestFor(first, most, room.width),
      largestFor(second, most, room.width),
    );
    return {
      word,
      breaks: [0, at, parts.length],
      uneven: Math.abs(span(first, word) - span(second, word)),
    };
  });
  const [best] = cuts.toSorted((one, other) => other.word - one.word || one.uneven - other.uneven);
  return best ?? whole;
}

function wrapped(parts: readonly Part[], { width, least }: LineRoom): Cut {
  const word = Math.max(
    leastInRows,
    Math.min(least + 2, ...parts.map(({ em }) => Math.floor(width / em))),
  );
  const breaks = [0];
  for (let at = 1; at < parts.length; at += 1) {
    if (span(parts.slice(breaks.at(-1), at + 1), word) > width) breaks.push(at);
  }
  return { word, breaks: [...breaks, parts.length] };
}
