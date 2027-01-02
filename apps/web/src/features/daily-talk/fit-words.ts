/** The places of the words of one row, in their order. */
export type WordRow = readonly number[];

export interface FitWordsOptions {
  /** The width of each word, in em. */
  readonly words: readonly number[];
  /** How much wider than that a browser may draw each word, in px. */
  readonly spare?: readonly number[] | undefined;
  /** The width of the meaning under each word in px, or nothing for a line without meanings. */
  readonly meanings: readonly number[];
  /** The space between two words, in em. */
  readonly wordGap: number;
  /** The width of the page that the line may take, in px. */
  readonly width: number;
  readonly largest: number;
  /** The largest size in two rows or more, so that they leave room for the picture of a talk. */
  readonly largestInRows: number;
  /** Below this size the line breaks into rows instead. */
  readonly least: number;
  /** Where the sense breaks the line, when it has to break. */
  readonly rows?: readonly WordRow[] | undefined;
}

export interface FittedWords {
  /** The size of the words, in px. */
  readonly word: number;
  readonly rows: readonly WordRow[];
  /** How far each word moves the next one on, in px. */
  readonly advances: readonly number[];
}

/** Sets the size and the rows of a line. */
export type WordsFit = (options: FitWordsOptions) => FittedWords;

/**
 * The size and the rows of a line in a talk. A meaning starts where its word starts, so a wide one moves the next word
 * on. One row wins as long as its words are not smaller than `least`. The `spare` room makes the words a little smaller,
 * but it never gives the line other rows.
 */
export function fitWords(options: FitWordsOptions): FittedWords {
  return withSpare(options, fitReckoned({ ...options, spare: undefined }));
}

/** Makes the words of a line small enough that its rows also hold them with the `spare` room. */
export function withSpare(options: FitWordsOptions, reckoned: FittedWords): FittedWords {
  const { rows } = reckoned;
  const word = sizesDown(reckoned.word, smallest).find((size) => areWithin(options, rows, size));
  return word === undefined || word === reckoned.word
    ? reckoned
    : { word, rows, advances: advancesAt(options, word) };
}

/** Whether each row of a line has room at a size. */
export function areWithin(
  options: FitWordsOptions,
  rows: readonly WordRow[],
  word: number,
): boolean {
  return rows.every((row) => rowWidth(options, row, word) <= options.width);
}

/** How far each word of a size moves the next one on, in px. Its meaning may be wider than the word. */
export function advancesAt(
  { words, meanings, wordGap }: FitWordsOptions,
  word: number,
): readonly number[] {
  return words.map((width, index) => advanceOf((width + wordGap) * word, meanings[index]));
}

function fitReckoned(options: FitWordsOptions): FittedWords {
  const { words, largest, largestInRows, least, rows: bySense } = options;
  const at = (word: number, rows: readonly WordRow[]): FittedWords => ({
    word,
    rows,
    advances: advancesAt(options, word),
  });
  const isWithin = (rows: readonly WordRow[], word: number) => areWithin(options, rows, word);

  const oneRow = [words.map((_, index) => index)];
  const single = sizesDown(largest, least).find((word) => isWithin(oneRow, word));
  if (single !== undefined) return at(single, oneRow);
  const inRows = Math.min(largest, largestInRows);
  if (bySense !== undefined) {
    const word = sizesDown(inRows, smallest).find((size) => isWithin(bySense, size));
    if (word !== undefined) return at(word, bySense);
  }
  const double = sizesDown(inRows, least).find((word) => {
    const rows = rowsAt(options, word);
    return rows.length <= 2 && isWithin(rows, word);
  });
  if (double !== undefined) return at(double, rowsAt(options, double));
  const any = sizesDown(Math.min(inRows, least), smallest).find((word) =>
    isWithin(rowsAt(options, word), word),
  );
  return at(any ?? smallest, rowsAt(options, any ?? smallest));
}

function sizesDown(from: number, to: number): readonly number[] {
  return Array.from({ length: Math.max(0, Math.floor(from - to) + 1) }, (_, step) => from - step);
}

function rowsAt(options: FitWordsOptions, word: number): readonly WordRow[] {
  const rows: number[][] = [[]];
  for (const index of options.words.keys()) {
    const row = rows.at(-1) ?? [];
    if (row.length > 0 && rowWidth(options, [...row, index], word) > options.width) {
      rows.push([index]);
    } else {
      row.push(index);
    }
  }
  return joinLoneLastWord(options, word, rows);
}

function joinLoneLastWord(
  options: FitWordsOptions,
  word: number,
  rows: readonly WordRow[],
): readonly WordRow[] {
  const [last = [], before = []] = rows.toReversed();
  const joining = before.at(-1);
  if (last.length !== 1 || before.length < 2 || joining === undefined) return rows;
  const joined = [joining, ...last];
  if (rowWidth(options, joined, word) > options.width) return rows;
  return [...rows.slice(0, -2), before.slice(0, -1), joined];
}

function roomsAt(options: FitWordsOptions, word: number): readonly number[] {
  const { words, spare, meanings, wordGap } = options;
  return words.map((width, index) =>
    advanceOf((width + wordGap) * word + (spare?.[index] ?? 0), meanings[index]),
  );
}

function rowWidth(options: FitWordsOptions, row: WordRow, word: number): number {
  const rooms = roomsAt(options, word);
  return row.reduce((sum, index, place) => {
    if (place < row.length - 1) return sum + (rooms[index] ?? 0);
    const spoken = (options.words[index] ?? 0) * word + (options.spare?.[index] ?? 0);
    return sum + Math.max(spoken, options.meanings[index] ?? 0);
  }, 0);
}

function advanceOf(spoken: number, meaning = 0): number {
  return Math.ceil(Math.max(spoken, meaning > 0 ? meaning + meaningGap : 0));
}

const meaningGap = 10;
const smallest = 16;
