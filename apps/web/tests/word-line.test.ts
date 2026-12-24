import { createContentCatalog, voices, type Syllable } from "@streetthai/content";
import { fitLine, lineJoinGap, lineWordGap, soundWidth, soundWidths } from "@streetthai/ui";
import { describe, expect, test } from "vitest";
import { frozenPack } from "./frozen-pack.ts";

const catalog = createContentCatalog("internal");
const [phrases, dishes] = await Promise.all([catalog.listPhrases(), catalog.listDishes()]);

/** Each window with its stage for one-line titles: `low` when the two cards are low strips. */
const windows = [
  { name: "1024x768", width: 568, room: 230, low: 320, largest: 60, largestInTwoRows: 46 },
  { name: "1200x800", width: 670, room: 299, low: 386, largest: 72, largestInTwoRows: 46 },
  { name: "1280x660", width: 750, room: 177, low: 264, largest: 72, largestInTwoRows: 46 },
  { name: "1280x800", width: 750, room: 299, low: 386, largest: 72, largestInTwoRows: 46 },
  { name: "1400x900", width: 856, room: 367, low: 454, largest: 84, largestInTwoRows: 60 },
  { name: "1440x900", width: 896, room: 367, low: 454, largest: 84, largestInTwoRows: 60 },
  { name: "1920x1080", width: 1240, room: 462, low: 568, largest: 112, largestInTwoRows: 88 },
] as const;

const secondTitleLine = 36;

describe.each(windows)("on the stage of a $name window", (stage) => {
  test("every committed phrase fits in both polite words, in one row or two, and stays readable", () => {
    const lines = phrases.flatMap(({ id, lines: spoken }) =>
      voices.map((voice) => ({ name: `${id} ${voice}`, syllables: spoken[voice].syllables })),
    );
    expect(lines.length).toBeGreaterThan(0);
    const wrong = lines.flatMap(({ name, syllables }) =>
      faultsOf(stage, syllables).map((fault) => `${name}: ${fault}`),
    );
    expect(wrong).toEqual([]);
  });
});

test.each([
  ["1024x768", 43],
  ["1280x660", 56],
  ["1280x800", 56],
  ["1440x900", 67],
  ["1920x1080", 93],
])("paying by scan stands at the size its frame draws in %s", (name, word) => {
  expect(fitLine({ ...stageOf(name), syllables: line("pay-by-scan") }).rows).toMatchObject([
    { size: { word } },
  ]);
});

test.each([
  ["1280x660", 36],
  ["1280x800", 46],
  ["1440x900", 55],
])("the longest order takes two rows broken by sense in %s", (name, word) => {
  const { low, ...stage } = stageOf(name);
  const syllables = line("order-holy-basil");
  const room = low - secondTitleLine;
  const { rows } = fitLine({ ...stage, room, syllables, firstRow: 5 });
  expect(rows).toMatchObject([
    { from: 0, to: 5, size: { word } },
    { from: 5, to: syllables.length, size: { word } },
  ]);
});

test.each([
  [848, 130, 93],
  [1072, 136, 118],
  [1232, 153, 135],
  [1500, 170, 165],
])("Home's phrase fills a stage %ipx wide", (width, largest, word) => {
  const options = { width, largest, largestInTwoRows: 46, room: 900, look: "home" } as const;
  expect(fitLine({ ...options, syllables: line("how-much") }).rows).toMatchObject([
    { size: { word } },
  ]);
});

test("a line that is too tall for its room keeps its smallest size, so the stage scrolls", () => {
  const { rows, height } = fitLine({ ...windows[3], room: 0, syllables: line("how-much") });
  expect(rows[0]?.size.word).toBe(28);
  expect(height).toBeGreaterThan(0);
});

test("the words of a row share one line, and its strokes start under them", () => {
  const { rows } = fitLine({ ...windows[3], syllables: line("order-holy-basil"), firstRow: 5 });
  for (const { size } of rows) {
    expect(size.wordsTop).toBe(rows[0]?.size.wordsTop);
    expect(size.strokesTop + size.high).toBeLessThan(size.rowHeight);
  }
});

test("every letter of every line has its real width", () => {
  const spelled = [
    ...phrases.flatMap(({ lines, replyVariants }) => [
      ...Object.values(lines),
      ...replyVariants.flatMap((reply) => Object.values(reply.lines)),
    ]),
    ...dishes.flatMap(({ sentences }) => Object.values(sentences)),
  ].flatMap(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling));
  const letters = new Set(
    spelled
      .join("")
      .normalize("NFC")
      .match(/\P{M}\p{M}*/gu),
  );
  expect([...letters].filter((letter) => !soundWidths.has(letter))).toEqual([]);
});

function stageOf(name: string): (typeof windows)[number] {
  const stage = windows.find((candidate) => candidate.name === name);
  if (stage === undefined) throw new Error(`no window ${name}`);
  return stage;
}

function line(id: string): readonly Syllable[] {
  const card = frozenPack.phrases.find((phrase) => phrase.id === id);
  if (card === undefined) throw new Error(`the pack has no ${id}`);
  return card.lines.male.syllables;
}

function rowWidth(row: readonly Syllable[], word: number): number {
  const gaps = row.slice(0, -1).map(({ joinsNext }) => (joinsNext ? lineJoinGap : lineWordGap));
  const words = row.map(({ soundSpelling }) => soundWidth(soundSpelling));
  return [...gaps, ...words].reduce((total, part) => total + part, 0) * word;
}

function faultsOf(stage: (typeof windows)[number], syllables: readonly Syllable[]): string[] {
  const one = fitLine({ ...stage, syllables });
  const isOneRow = one.rows.length === 1;
  const { rows, height } = isOneRow ? one : fitLine({ ...stage, syllables, room: stage.low });
  const starts = rows.map(({ from }) => from);
  const ends = rows.map(({ to }) => to);
  return [
    rows.length > 2 && "more than two rows",
    height > (isOneRow ? stage.room : stage.low) && "too tall",
    String([...starts, syllables.length]) !== String([0, ...ends]) && "a syllable is missing",
    rows.some(({ size }) => size.word < 28) && "too small",
    rows.some(({ to }) => syllables[to - 1]?.joinsNext) && "a word is broken",
    rows.some(
      ({ from, to, size }) => rowWidth(syllables.slice(from, to), size.word) > stage.width,
    ) && "too wide",
  ].filter((fault) => typeof fault === "string");
}
