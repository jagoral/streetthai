import { describe, expect, test } from "vitest";
import {
  fitLine,
  fitLineBySentence,
  lineWordGap,
  placeMeanings,
  stageWindows,
  toneStrokePoint,
  widthWithMeanings,
  wordAdvances,
  wordByWordGap,
  wordByWordSize,
  type LineSyllable,
} from "../index.ts";

const scan = line("sà-gɛɛn jàai dâai mái kráp");
const short = [26, 22, 22, 43, 69];
const wide = [30, 24, 26, 200, 72];
const [stage] = stageWindows;

describe("a word under which a meaning stands", () => {
  test("moves the next word on only when its meaning is wider than the word", () => {
    const plain = wordAdvances(scan, 50, { widths: [], gap: 14 });
    expect(plain).toHaveLength(5);
    expect(wordAdvances(scan, 50, { widths: short, gap: 14 })).toEqual(plain);
    const moved = wordAdvances(scan, 50, { widths: wide, gap: 14 });
    expect(moved.map((advance, index) => advance === plain[index])).toEqual([
      true,
      true,
      true,
      false,
      true,
    ]);
    expect(moved[3]).toBe(214);
  });

  test("takes a second row for wide meanings only where the line may break for them", () => {
    const meanings = { widths: wide.map((width) => width * 2), gap: 14, height: 32 };
    const options = { ...stage, syllables: scan, smallest: 20, meanings };
    expect(fitLine(options).rows).toHaveLength(1);
    expect(fitLine({ ...options, breaksForMeanings: true }).rows).toHaveLength(2);
    const fitting = { ...meanings, widths: short };
    expect(fitLine({ ...options, meanings: fitting, breaksForMeanings: true }).rows).toHaveLength(
      1,
    );
  });

  test("makes all words of the line smaller when the line would be too long", () => {
    const without = fitLine({ ...stage, syllables: scan });
    const meanings = { widths: wide, gap: 14, height: 32 };
    const small = fitLine({ ...stage, syllables: scan, meanings });
    const word = small.rows[0]?.size.word ?? 0;
    expect(small.rows).toHaveLength(1);
    expect(word).toBeLessThan(without.rows[0]?.size.word ?? 0);
    expect(small.rows[0]?.places?.width).toBeLessThanOrEqual(stage.width);
    const fitting = { ...meanings, widths: short };
    const same = fitLine({ ...stage, syllables: scan, meanings: fitting });
    expect(same.rows).toMatchObject(without.rows);
  });

  test("counts its height in a low window", () => {
    const { size, height } = lowLine();
    expect(height).toBeLessThanOrEqual(150);
    expect(size).toBeLessThan(43);
  });

  test("keeps the rows of a line in two rows", () => {
    const syllables = line("kɔ̌ɔ kâao pàt gà-prao gài kài daao nʉ̀ng jaan kráp");
    const widths = [30, 26, 40, 110, 60, 30, 34, 30, 40, 72];
    const options = { ...stage, room: 320, syllables, firstRow: 4 };
    const without = fitLine(options);
    const small = fitLine({ ...options, meanings: { widths, gap: 14, height: 32 } });
    const ends = ({ rows }: typeof small) => rows.map(({ to }) => to);
    expect(ends(small)).toEqual(ends(without));
    expect(small.height).toBeLessThanOrEqual(options.room);
  });
});

describe("the places of the meanings in a row", () => {
  const below = { widths: [30, 90, 26, 200, 72], gap: 14 };

  test("leave the usual space between two words when a wide meaning fits beside its neighbours", () => {
    const oneWide = { widths: [30, 90, 26, 40, 72], gap: 14 };
    const usual = wordAdvances(scan, 50, { widths: [], gap: 0 });
    const { advances, lefts } = placeMeanings(scan, 50, oneWide);
    expect(advances.slice(0, -1).map(Math.round)).toEqual(usual.slice(0, -1).map(Math.round));
    expect(lefts[1]).toBeLessThan(0);
  });

  test("use the free space beside their neighbours, and stay apart and under their words", () => {
    const { advances, lefts, width } = placeMeanings(scan, 50, below);
    expect(width).toBeLessThan(widthWithMeanings(scan, 50, below));
    expect(lefts.some((left) => left < 0)).toBe(true);
    const usual = wordAdvances(scan, 50, { widths: [], gap: 0 });
    let x = 0;
    let free = 0;
    for (const [index, text] of below.widths.entries()) {
      const isLast = index === below.widths.length - 1;
      const box = (usual[index] ?? 0) - (isLast ? 0 : lineWordGap * 50);
      const left = lefts[index] ?? 0;
      expect(x + left).toBeGreaterThanOrEqual(free - 0.001);
      expect(Math.min(left + text, box) - Math.max(left, 0)).toBeCloseTo(Math.min(text, box));
      expect(x + left + text).toBeLessThanOrEqual(width + 0.001);
      free = x + left + text + below.gap;
      x += advances[index] ?? 0;
      expect(advances[index]).toBeGreaterThanOrEqual((usual[index] ?? 0) - 0.001);
    }
  });
});

test("a line breaks between two words, also when one of its rows then has a single syllable", () => {
  const { rows } = fitLine({
    ...stage,
    width: 200,
    smallest: stage.largest,
    syllables: line("pə̂əm mǔu-sàp kráp"),
  });
  expect(rows.map(({ from }) => from)).toEqual([0, 1]);
});

describe("a line of two sentences in two rows", () => {
  const syllables = line("gʉ̀ap lɛ́ɛo pûut bɛ̀ɛp-níi ná kráp");
  const options = { ...stage, syllables };

  test("starts its second row with the second sentence, at the same size", () => {
    const even = fitLine(options);
    const bySentence = fitLineBySentence(options, [2]);
    expect(even.rows.map(({ from }) => from)).toEqual([0, 3]);
    expect(bySentence.rows.map(({ from }) => from)).toEqual([0, 2]);
    expect(bySentence.rows[0]?.size.word).toBe(even.rows[0]?.size.word);
  });

  test("lets the words get up to a tenth smaller for it", () => {
    const large = { ...options, room: 400 };
    const even = fitLine({ ...large, width: 460 }).rows[0]?.size.word ?? 0;
    const { rows } = fitLineBySentence({ ...large, width: 460 }, [2]);
    expect(rows.map(({ from }) => from)).toEqual([0, 2]);
    expect(rows[0]?.size.word).toBeLessThan(even);
    expect(rows[0]?.size.word).toBeGreaterThanOrEqual(even * 0.9);
  });

  test("keeps its break when the words would get much smaller, or in one row", () => {
    const narrow = { ...options, width: 300, room: 400 };
    expect(fitLineBySentence(narrow, [2])).toEqual(fitLine(narrow));
    const oneRow = { ...options, syllables: line("maa gin kráp") };
    expect(fitLineBySentence(oneRow, [1])).toEqual(fitLine(oneRow));
  });
});

describe("the ring on the first of two rows", () => {
  test("stays clear of the tail of the first letter, also when no tone of the row is higher", () => {
    const syllables = line("pʉ̂an gin náam lɛ́ɛo pai dəən lên gan mǎi ná kráp").map((one) => ({
      ...one,
      tone: "mid" as const,
    }));
    const { rows } = fitLine({ ...stage, room: stage.low, syllables });
    const [first] = rows;
    expect(rows).toHaveLength(2);
    const { word = 0, strokesTop = 0, high = 0, ring = 0, wordsTop = 0 } = first?.size ?? {};
    const letters = wordsTop + word * (0.218 + 0.82);
    const top = strokesTop + toneStrokePoint("mid", 0).y * high - ring / 2;
    expect(top - letters).toBeGreaterThanOrEqual(word * 0.24 + 2.9);
  });
});

describe("the line in More", () => {
  test("is as large as one row allows, from 25 down to 17", () => {
    const at = (width: number) => wordByWordSize({ syllables: scan, meanings: short, width });
    expect(at(342)).toBe(25);
    const small = at(290);
    expect(small).toBeLessThan(25);
    expect(small).toBeGreaterThanOrEqual(17);
    const used = widthWithMeanings(
      scan,
      small,
      { widths: short, gap: wordByWordGap },
      wordByWordGap,
    );
    expect(used).toBeLessThanOrEqual(290);
  });

  test("keeps 25 and takes more rows when even 17 is too long for one", () => {
    expect(wordByWordSize({ syllables: scan, meanings: wide, width: 312 })).toBe(25);
  });
});

function lowLine() {
  const meanings = { widths: short, gap: 14, height: 32 };
  const { rows, height } = fitLine({ ...stage, room: 150, syllables: scan, meanings });
  return { size: rows[0]?.size.word, height };
}

function line(spelling: string): readonly LineSyllable[] {
  return spelling.split(" ").flatMap((word) => {
    const parts = word.split("-");
    return parts.map((soundSpelling, index) => ({
      soundSpelling,
      tone: "mid" as const,
      joinsNext: index < parts.length - 1,
    }));
  });
}
