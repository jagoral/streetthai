import type { Syllable } from "@streetthai/content";
import { soundWidth } from "@streetthai/ui";
import { expect, test } from "vitest";
import { fitCardLine, type CardFit, type CardRoom } from "../src/features/phrases/card-fit.ts";

const tall: CardRoom = { width: 342, heights: { large: 420, small: 440 } };

test("a line stands as large as its height allows, in steps, and no larger", () => {
  const line = lineOf("yang ləəi hǐu lɛ́ɛo kráp");
  const sizes = [420, 310, 262, 220, 80].map(
    (height) => fitCardLine(line, { ...tall, heights: { large: height, small: height } }).size.word,
  );
  expect(sizes).toEqual([48, 40, 34, 30, 23]);
});

test("two rows at 30 px come before three rows at a larger size", () => {
  const line = lineOf("yang ləəi hǐu lɛ́ɛo kráp maa gin");
  const fit = fitCardLine(line, { width: 312, heights: { large: 700, small: 700 } });
  expect(fit.rows).toBe(2);
  expect(fit.size.word).toBeGreaterThanOrEqual(30);
});

test("the rows are even, so that the last word never stands alone", () => {
  const line = lineOf("maa gin kâao ləəi kráp");
  const { rows, width = 0 } = fitCardLine(line, tall);
  expect(rows).toBe(2);
  expect(width).toBeLessThan(342);
  expect(rowsAt(line, width)).toEqual(["maa gin kâao", "ləəi kráp"]);
});

test.each(["sà-wàt-dii kráp", "mâi-bpen-rai kráp", "yùu tîi-nîi kráp", "jàai ngən-sòt kráp"])(
  "%s gets a little smaller rather than leave the polite word alone",
  (spelling) => {
    const line = lineOf(spelling);
    const { rows, size } = fitCardLine(line, tall);
    expect(rows).toBe(1);
    expect(size.word).toBeGreaterThanOrEqual(34);
  },
);

test("a line in one row for its last word is as large as the row allows", () => {
  const { size } = fitCardLine(lineOf("sà-wàt-dii kráp"), tall);
  expect(size.word).toBeGreaterThanOrEqual(46);
});

test("the last word stays alone when only words under 34 px would bring it to the others", () => {
  const line = lineOf("pǒm mii nɔ́ɔng-chaai kráp");
  const { rows, size } = fitCardLine(line, tall);
  expect(rows).toBe(2);
  expect(size.word).toBeGreaterThanOrEqual(30);
});

test("a new sentence starts a row, at the same size and in as many rows", () => {
  const line = lineOf("sà-wàt-dii chʉ̂ʉ à-rai kráp");
  const meanings = { widths: [32, 39, 32, 79], gap: 14, height: 20 };
  const even = fitCardLine(line, tall, meanings);
  const bySentence = fitCardLine(line, tall, meanings, [1]);
  expect(even.meant?.map(({ from }) => from)).toEqual([0, 2]);
  expect(bySentence.meant?.map(({ from }) => from)).toEqual([0, 1]);
  expect(bySentence).toMatchObject({ size: even.size, rows: even.rows, title: even.title });
});

test("a new sentence starts a row without meanings too", () => {
  const line = lineOf("sà-wàt-dii chʉ̂ʉ à-rai kráp");
  expect(fitCardLine(line, tall).starts).toBeUndefined();
  expect(fitCardLine(line, tall, undefined, [1]).starts).toEqual([0, 1]);
});

test("with slack a new sentence starts a row where the page then scrolls a little", () => {
  const line = lineOf("yang ləəi lɛ́ɛo pîi lâ kráp");
  const low: CardRoom = { width: 312, heights: { large: 170, small: 170 } };
  const withSlack: CardRoom = { ...low, slack: 24 };
  expect(fitCardLine(line, low, undefined, [2])).toMatchObject({ rows: 1, fits: true });
  expect(fitCardLine(line, withSlack, undefined, [2])).toMatchObject({
    starts: [0, 2],
    fits: false,
  });
  expect(fitCardLine(line, withSlack)).toEqual(fitCardLine(line, low));
});

test("a line in one row stays in one, whatever it says", () => {
  expect(fitCardLine(lineOf("maa gin kráp"), tall, undefined, [1])).toMatchObject({ rows: 1 });
});

test("a sentence of one short word gets no row to itself over a long one", () => {
  const line = lineOf("âao yɛ̂ɛ ləəi kráp");
  const even = fitCardLine(line, tall);
  expect(even.rows).toBe(2);
  expect(fitCardLine(line, tall, undefined, [1])).toEqual(even);
});

test("a sentence starts no row when its words would be too wide for one", () => {
  const line = lineOf("dâai kɔ̌ɔ-tôot-kɔ̌ɔ-tôot dûai-ná-dûai kráp");
  const even = fitCardLine(line, tall);
  expect(even.rows).toBe(2);
  expect(fitCardLine(line, tall, undefined, [1])).toEqual(even);
});

test("with meanings each word takes at least the width of what stands under it", () => {
  const line = lineOf("maa jàak nǎi kráp");
  const plain = fitCardLine(line, tall);
  const meant = fitCardLine(line, tall, { widths: [60, 60, 160, 160], gap: 10, height: 20 });
  expect(plain.meant).toBeUndefined();
  expect(meant.meant?.map(({ from, to }) => [from, to])).toEqual([
    [0, 2],
    [2, 4],
  ]);
});

test("the meanings of a row start under its own lowest stroke, so a flat row is less high", () => {
  const widths = [30, 30, 30, 30, 30, 30];
  const line = lineOf("maa gin kâao-kâao nǎi-nǎi ləəi kráp");
  const { meant = [], size } = fitCardLine(line, tall, { widths, gap: 10, height: 20 });
  expect(meant.length).toBeGreaterThan(1);
  for (const { meaningTop, height } of meant) {
    expect(meaningTop).toBeGreaterThan(size.strokesTop);
    expect(height).toBeGreaterThanOrEqual(meaningTop + 20);
  }
  const small = fitCardLine(
    line,
    { width: 200, heights: { large: 10, small: 10 } },
    { widths, gap: 10, height: 20 },
  );
  for (const { meaningTop, height } of small.meant?.slice(0, -1) ?? []) {
    expect(height - meaningTop - 20).toBeGreaterThanOrEqual(12);
  }
  const topOf = (tone: Syllable["tone"]) => {
    const said = lineOf("maa gin").map((syllable) => ({ ...syllable, tone }));
    return fitCardLine(said, tall, { widths: [30, 30], gap: 10, height: 20 }).meant?.[0]
      ?.meaningTop;
  };
  expect(topOf("mid")).toBeLessThan(topOf("low") ?? 0);
});

test("the polite word gets no row to itself for its meaning either, while the words stay at 34 px", () => {
  const meanings = { widths: [40, 80], gap: 10, height: 20 };
  const { rows, size } = fitCardLine(lineOf("sà-wàt-dii kráp"), tall, meanings);
  expect(rows).toBe(1);
  expect(size.word).toBeGreaterThanOrEqual(34);
});

test("letters that a browser rounds up to whole pixels take no row more", () => {
  for (const spelling of [
    "ao à-rai dii kráp",
    "maa gin kâao ləəi kráp",
    "yang ləəi hǐu lɛ́ɛo kráp",
  ]) {
    const line = lineOf(spelling);
    for (const height of [420, 310, 262, 220]) {
      for (const full of [272, 312, 342]) {
        const heights = { large: height, small: height };
        const { rows, size, width = full } = fitCardLine(line, { width: full, heights });
        expect(rowsAt(line, width, size.word, 0.5).length, `${spelling} at ${size.word}`).toBe(
          rows,
        );
      }
    }
  }
});

test("the title gets smaller before the words are cut, and only then the page scrolls", () => {
  const line = lineOf("maa gin kâao ləəi kráp");
  expect(fitCardLine(line, { width: 342, heights: { large: 60, small: 110 } })).toMatchObject({
    title: "small",
    fits: true,
  });
  expect(fitCardLine(line, { width: 342, heights: { large: 20, small: 30 } })).toMatchObject({
    title: "small",
    fits: false,
  });
});

test("a word that is wider than the row makes the line smaller, and is never cut while a size fits", () => {
  const line = lineOf("sà-wàt-dii-kráp ná");
  const fit = fitCardLine(line, { width: 200, heights: { large: 900, small: 900 } });
  expect(fit.size.word).toBeLessThan(48);
  expect(rowsAt(line, fit.width ?? 200, fit.size.word)).toContain("sà-wàt-dii-kráp");
});

test("a wide meaning takes two rows only where the page has the room", () => {
  const line = lineOf("lɛ́ɛo pîi lâ kráp");
  const meanings = {
    widths: [26, 25, 78, 78],
    broken: [undefined, undefined, 42, 41],
    gap: 14,
    height: 20,
  };
  const fitIn = (height: number) =>
    fitCardLine(line, { width: 342, heights: { large: height, small: height } }, meanings);
  const roomy = fitIn(160);
  const oneRow = heightOf(roomy) - 16;
  expect(roomy.places?.map(({ width }) => width)).toEqual([undefined, undefined, 42, undefined]);

  const tight = fitIn(oneRow + 15);
  expect(tight.size.word).toBe(roomy.size.word);
  expect(tight.places?.every(({ width }) => width === undefined)).toBe(true);
  expect(heightOf(tight)).toBe(oneRow);
  expect(heightOf(fitIn(oneRow + 16))).toBe(oneRow + 16);
});

function lineOf(spelling: string): readonly Syllable[] {
  return spelling.split(" ").flatMap((word) =>
    word.split("-").map((soundSpelling, index, all) => ({
      soundSpelling,
      tone: "mid" as const,
      joinsNext: index < all.length - 1,
    })),
  );
}

/**
 * The rows that a browser makes of a line, with the widths of the letters in Noto Sans. `rounding` is what
 * each letter gets wider, in px.
 */
function rowsAt(
  line: readonly Syllable[],
  width: number,
  letters = 48,
  rounding = 0,
): readonly string[] {
  const words: string[] = [];
  let word = "";
  for (const { soundSpelling, joinsNext } of line) {
    word += soundSpelling + (joinsNext ? "-" : "");
    if (joinsNext) continue;
    words.push(word);
    word = "";
  }
  const rows: string[][] = [[]];
  let used = 0;
  for (const one of words) {
    const wide = widthOf(one) * letters + rounding * one.normalize("NFC").length;
    const isNew = used > 0 && used + 0.36 * letters + wide > width;
    if (isNew) rows.push([]);
    rows.at(-1)?.push(one);
    used = isNew || used === 0 ? wide : used + 0.36 * letters + wide;
  }
  return rows.map((row) => row.join(" "));
}

function widthOf(word: string): number {
  const syllables = word.split("-");
  return (
    syllables.reduce((total, syllable) => total + soundWidth(syllable), 0) +
    0.215 * (syllables.length - 1)
  );
}

/** The height of the rows with their meanings, in px. */
function heightOf({ meant = [] }: CardFit): number {
  return meant.reduce((total, row) => total + row.height, 0);
}
