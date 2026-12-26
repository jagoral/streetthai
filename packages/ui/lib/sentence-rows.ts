/** The widths of the words of a line at one size, and the space between two of them, in px. */
export interface LineAtSize {
  readonly words: readonly number[];
  readonly gap: number;
}

/**
 * The rows that start with the most sentences, and of those the most even ones, or `undefined` when `even`
 * starts with as many. They are as many rows as before, and neither the last word nor a short first one gets
 * a row to itself. The best rows from each word on are worked out once, so a long line takes no longer.
 */
export function sentenceRows(
  line: LineAtSize,
  even: readonly number[],
  sentences: readonly number[],
  full: number,
): readonly number[] | undefined {
  if (sentences.every((start) => even.includes(start))) return undefined;
  const { words, gap } = line;
  const known = new Map<string, RowsFrom | undefined>();
  const bestFrom = (from: number, rows: number): RowsFrom | undefined => {
    const key = `${from}/${rows}`;
    if (!known.has(key)) known.set(key, findFrom(from, rows));
    return known.get(key);
  };
  const findFrom = (from: number, rows: number): RowsFrom | undefined => {
    const isUnderFirst = from === 1;
    const most = isUnderFirst ? Math.min(full, 2 * (words[0] ?? 0)) : full;
    const opened = sentences.includes(from) ? 1 : 0;
    let best: RowsFrom | undefined;
    let width = -gap;
    for (let to = from + 1; to <= words.length; to += 1) {
      width += gap + (words[to - 1] ?? 0);
      if (width > most) break;
      const isLastAlone = to === words.length && to - from === 1;
      const rest = rows === 1 ? endOf(to === words.length && !isLastAlone) : bestFrom(to, rows - 1);
      if (rest === undefined) continue;
      const found = {
        starts: [from, ...rest.starts],
        opened: opened + rest.opened,
        uneven: width ** 2 + rest.uneven,
      };
      if (best === undefined || isBetter(found, best)) best = found;
    }
    return best;
  };
  const best = bestFrom(0, even.length);
  const openedNow = even.filter((start) => sentences.includes(start)).length;
  return best !== undefined && best.opened > openedNow ? best.starts : undefined;
}

/** The width of each row, in px. */
export function rowWidths(
  { words, gap }: LineAtSize,
  starts: readonly number[],
): readonly number[] {
  return starts.map((from, row) => {
    const inRow = words.slice(from, starts[row + 1]);
    return inRow.reduce((total, word) => total + word, gap * (inRow.length - 1));
  });
}

/** The best rows from one word to the end of the line. */
interface RowsFrom {
  readonly starts: readonly number[];
  /** How many of them start with a sentence. */
  readonly opened: number;
  /** The sum of the squares of their widths, which is least when they are even. */
  readonly uneven: number;
}

function endOf(isWhole: boolean): RowsFrom | undefined {
  return isWhole ? { starts: [], opened: 0, uneven: 0 } : undefined;
}

function isBetter(one: RowsFrom, other: RowsFrom): boolean {
  return one.opened === other.opened ? one.uneven < other.uneven : one.opened > other.opened;
}
