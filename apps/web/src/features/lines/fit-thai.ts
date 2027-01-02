/** The measures of a Thai line for somebody else to read, in px. */
export interface ThaiRoom {
  readonly width: number;
  readonly height: number;
  /** The letters are never larger. */
  readonly largest: number;
}

export interface FittedThai {
  readonly fontSize: number;
  /** The places of the words in the line, row by row. */
  readonly rows: readonly (readonly number[])[];
}

/**
 * The largest letters at which a line fits its room, broken only between its words. `words` is the width of each word
 * in em. The last word, which is the polite one, stands alone on a row only when the letters would fall under 72 px
 * otherwise. Where nothing fits, the smallest letters stay, and the page scrolls.
 */
export function fitThai(
  words: readonly number[],
  { width, height, largest }: ThaiRoom,
  lineHeight = thaiLineHeight,
): FittedThai {
  const fitsAt = (fontSize: number): FittedThai | undefined => {
    const rows = rowsAt(words, width / fontSize);
    const isHigher = rows.length * fontSize * lineHeight > height;
    const isWider = words.some((word) => word * fontSize > width);
    return isHigher || isWider ? undefined : { fontSize, rows };
  };
  const sizes = Array.from({ length: Math.max(0, largest - smallest) + 1 }, (_, i) => largest - i);
  const fitting = sizes.flatMap((size) => fitsAt(size) ?? []);
  const together = fitting.find(({ rows }) => rows.length === 1 || rows.at(-1)?.length !== 1);
  const [first] = fitting;
  if (together !== undefined && together.fontSize >= goodToRead) return together;
  return first ?? { fontSize: smallest, rows: rowsAt(words, width / smallest) };
}

/** Thai has marks over and under its letters. */
export const thaiLineHeight = 1.4;

const goodToRead = 72;
const smallest = 32;

function rowsAt(words: readonly number[], room: number): readonly (readonly number[])[] {
  const rows: number[][] = [];
  let used = 0;
  for (const [index, word] of words.entries()) {
    const row = rows.at(-1);
    if (row === undefined || used + word > room) {
      rows.push([index]);
      used = word;
    } else {
      row.push(index);
      used += word;
    }
  }
  return rows;
}
