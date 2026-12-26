import type { Syllable } from "@streetthai/content";
import { soundWidth } from "@streetthai/ui";
import { expect, test } from "vitest";
import { fitCardLine, type CardRoom } from "../src/features/phrases/card-fit.ts";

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
