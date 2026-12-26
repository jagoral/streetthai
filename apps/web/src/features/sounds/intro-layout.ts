import type { Syllable } from "@streetthai/content";
import {
  stepSize,
  toneStrokePoint,
  toneStrokeTop,
  type PhraseSize,
  type Tone,
} from "@streetthai/ui";

/** How the words of a screen stand on a phone, as the classes of `sounds-screen.tsx` place them. */
export type PhoneGrid = "wide" | "narrow" | "sideways";

/** The words of each screen in rows. Sideways it is one row. */
export const phoneRows: Readonly<
  Record<Exclude<PhoneGrid, "sideways">, readonly (readonly number[])[]>
> = {
  wide: [
    [1, 1],
    [1, 1],
    [3, 2],
    [2, 2],
  ],
  narrow: [
    [1, 1],
    [1, 1],
    [2, 1, 2],
    [2, 2],
  ],
};

export interface IntroLook {
  readonly word: number;
  /** The size of every word. The words of a row stand on one line and share it. */
  readonly sizes: readonly PhraseSize[];
  /** How far the block is from the text over it, how far its rows and its columns stand apart, in px. */
  readonly top: number;
  readonly rowGap: number;
  readonly columnGap: number;
  /** From the lowest point of the strokes of each word to its label, in px. */
  readonly labelGaps: readonly number[];
}

export interface PhoneRoom {
  readonly width: number;
  /** From the text over the words to the player, in px. */
  readonly height: number;
  /** Whether the phone is lower than 800 px. */
  readonly isLow: boolean;
  readonly grid: PhoneGrid;
  /** How high a label is, in px. */
  readonly label: number;
  /** The largest word, when another screen allows less. */
  readonly largest?: number;
}

/** How high the label of each screen is on a phone, in px. The last one has two lines. */
const labelHeights: readonly number[] = [26, 26, 24, 38];

/** Every screen on a phone. The first two show pairs of large words, which have the same size. */
export function layOutPhoneScreens(
  screens: readonly (readonly (readonly Syllable[])[])[],
  room: Omit<PhoneRoom, "label">,
): readonly IntroLook[] {
  const looks = screens.map((words, screen) =>
    layOutPhone(screen, words, { ...room, label: labelHeights[screen] ?? 24 }),
  );
  const pair = Math.min(...looks.slice(0, 2).map(({ word }) => word));
  const paired = screens
    .slice(0, 2)
    .map((words, screen) => layOutPhone(screen, words, { ...room, label: 26, largest: pair }));
  const top = Math.min(...paired.map((look) => look.top));
  const rowGap = Math.min(...paired.map((look) => look.rowGap));
  return looks.map((look, screen) => {
    const equal = paired[screen];
    return equal === undefined ? look : { ...equal, top, rowGap };
  });
}

/**
 * The words of a screen on a phone. The width gives the first size. When the words are too high for the
 * room over the player, the words, their strokes and the gaps get smaller together, down to 40 px,
 * or 32 px on a phone held sideways, where all words stand in one row. Then only the gaps close up.
 */
function layOutPhone(
  screen: number,
  words: readonly (readonly Syllable[])[],
  { width, height, isLow, grid, label, largest = Number.POSITIVE_INFINITY }: PhoneRoom,
): IntroLook {
  const isNarrow = width < 340;
  const { wide, narrow, rowGap, columnGap, labelGap } = phoneScreens[screen] ?? noScreen;
  const first = isNarrow ? narrow : wide;
  const isSideways = grid === "sideways";
  const top = isSideways ? 12 : isNarrow || isLow ? 22 : 36;
  const rows = isSideways ? [words.length] : (phoneRows[grid][screen] ?? []);
  for (let word = Math.min(first, largest); ; word -= 1) {
    const share = word / wide;
    const sizes = sizesOf(rows, words, word);
    const gaps = words.map((_word, index) => labelGap ?? underStroke(words[index], sizes[index]));
    const look: IntroLook = {
      word,
      sizes,
      top,
      rowGap: rowGap * share,
      columnGap: isSideways ? sidewaysGap : columnGap * (screen === 3 ? 1 : share),
      labelGaps: isSideways ? gaps.map(() => Math.max(...gaps)) : gaps,
    };
    const over = top + blockHeight(rows, look, label) + free - height;
    if (over <= 0) return look;
    if (word <= (isSideways ? smallestSideways : smallest)) return closeUp(look, over, rows.length);
  }
}

export interface DesktopRoom {
  /** The width of the row of words, in px. */
  readonly width: number;
  /** From the text over the words to the player, in px. */
  readonly height: number;
  readonly isLow: boolean;
  /** How many CSS px one frame px is. */
  readonly scale: number;
}

export interface DesktopLook extends Pick<IntroLook, "word" | "sizes"> {
  /** How far the labels are under the row, in frame px. */
  readonly labelGap: number;
}

/**
 * Every screen on a desktop, with all its words on one line. Narrower and lower windows have smaller words,
 * so that the player stays in the window. The first two screens have words of the same size.
 */
export function layOutDesktopScreens(
  screens: readonly (readonly (readonly Syllable[])[])[],
  room: DesktopRoom,
): readonly DesktopLook[] {
  const looks = screens.map((words, screen) => layOutDesktop(screen, words, room));
  const pair = Math.min(...looks.slice(0, 2).map(({ word }) => word));
  return looks.map((look, screen) =>
    screen < 2 ? layOutDesktop(screen, screens[screen] ?? [], room, pair) : look,
  );
}

function layOutDesktop(
  screen: number,
  words: readonly (readonly Syllable[])[],
  { width, height, isLow, scale }: DesktopRoom,
  largest = Number.POSITIVE_INFINITY,
): DesktopLook {
  const share = Math.min(1, width / scale / widestRow) * (isLow ? 0.8 : 1);
  const labelGap = screen < 2 ? 18 : 12;
  const first = Math.round((desktopWords[screen] ?? 0) * share) * scale;
  for (let word = Math.min(first, largest); ; word -= scale) {
    const sizes = sizesOf([words.length], words, word, Number.POSITIVE_INFINITY);
    const row = Math.max(...sizes.map(({ rowHeight }) => rowHeight));
    const isHighest = row + (labelGap + desktopLabel) * scale > height;
    if (word <= smallest * scale || !isHighest) return { word, sizes, labelGap };
  }
}

/** The row of words of a desktop screen, in frame px. */
export const widestRow = 1040;

interface PhoneScreen {
  /** The word size on a phone 390 px wide, and on one 360 px wide. */
  readonly wide: number;
  readonly narrow: number;
  readonly rowGap: number;
  readonly columnGap: number;
  /** A label stands this far under a row, or else right under the stroke of its own word. */
  readonly labelGap?: number;
}

const phoneScreens: readonly PhoneScreen[] = [
  { wide: 70, narrow: 56, rowGap: 40, columnGap: 0 },
  { wide: 70, narrow: 56, rowGap: 40, columnGap: 0 },
  { wide: 47, narrow: 42, rowGap: 64, columnGap: 29, labelGap: 12 },
  { wide: 60, narrow: 52, rowGap: 21, columnGap: 29, labelGap: 6 },
];
const noScreen: PhoneScreen = { wide: 40, narrow: 40, rowGap: 0, columnGap: 0 };
const desktopWords: readonly number[] = [122, 122, 76, 88];
/** How high a label of a desktop is, in frame px. */
const desktopLabel = 28;
const smallest = 40;
const smallestSideways = 32;
const sidewaysGap = 40;
/** The least that rows stand apart, and that the first one is under the text, in px. */
const closestRows = 14;
const closestTop = 4;
/** What stays free between the last label and the player, in px. */
const free = 12;
const highestUnused = 0.06;
const lineFree = 7.4;

/** Takes px that are too many from between the rows, and then from over them. */
function closeUp(look: IntroLook, over: number, rows: number): IntroLook {
  const between = rows - 1;
  const most = Math.max(0, look.rowGap - closestRows) * between;
  const saved = Math.min(over, most);
  const rowGap = between === 0 ? look.rowGap : look.rowGap - saved / between;
  return { ...look, rowGap, top: Math.max(closestTop, look.top - (over - saved)) };
}

function sizesOf(
  rows: readonly number[],
  words: readonly (readonly Syllable[])[],
  word: number,
  ring?: number,
): readonly PhraseSize[] {
  let at = 0;
  return rows.flatMap((count) => {
    const row = words.slice(at, at + count);
    at += count;
    const tops = row.flat().map(({ tone }) => toneStrokeTop(tone));
    const size = stepSize(word, Math.max(0, Math.min(...tops) - highestUnused), ring);
    const tight = { ...size, rowHeight: size.rowHeight - lineFree };
    return row.map(() => tight);
  });
}

/** Leaves 12 px between the lowest point of a stroke and its label. */
function underStroke(
  syllables: readonly Syllable[] | undefined,
  size: PhraseSize | undefined,
): number {
  const tone = syllables?.[0]?.tone;
  if (tone === undefined || size === undefined) return 0;
  const lowest = size.strokesTop + lowestOf(tone) * size.high + size.stroke / 2;
  return Math.max(2, lowest + 11 - size.rowHeight);
}

/** The lowest point of a stroke, as a share of its height. */
function lowestOf(tone: Tone): number {
  return Math.max(...Array.from({ length: 11 }, (_none, at) => toneStrokePoint(tone, at / 10).y));
}

function blockHeight(
  rows: readonly number[],
  { sizes, rowGap, labelGaps }: Pick<IntroLook, "sizes" | "rowGap" | "labelGaps">,
  label: number,
): number {
  let at = 0;
  const heights = rows.map((count) => {
    const from = at;
    at += count;
    return Math.max(
      ...sizes
        .slice(from, at)
        .map((size, index) => size.rowHeight + (labelGaps[from + index] ?? 0)),
    );
  });
  return heights.reduce((total, height) => total + height + label, 0) + rowGap * (rows.length - 1);
}
