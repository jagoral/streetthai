import { createContentCatalog, voices, type Syllable } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { fitLine, lineFaults, stageFaults, stageWindows, type StageWindow } from "@streetthai/ui";
import { describe, expect, test } from "vitest";
import { allPhrases } from "./all-phrases.ts";
import { frozenPack } from "./frozen-pack.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const [phrases, prices, dishes] = await Promise.all([
  allPhrases(catalog),
  catalog.listPrices(),
  catalog.listDishes(),
]);

const secondTitleLine = 36;

describe.each(stageWindows)("on the stage of a $name window", (stage) => {
  test("every committed phrase fits in both polite words, in one row or two, and stays readable", () => {
    const lines = phrases.flatMap(({ id, lines: spoken }) =>
      voices.map((voice) => ({ name: `${id} ${voice}`, syllables: spoken[voice].syllables })),
    );
    expect(lines.length).toBeGreaterThan(0);
    const wrong = lines.flatMap(({ name, syllables }) =>
      stageFaults(syllables, stage).map((fault) => `${name}: ${fault}`),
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
  const { rows, height } = fitLine({ ...stageWindows[3], room: 0, syllables: line("how-much") });
  expect(rows[0]?.size.word).toBe(28);
  expect(height).toBeGreaterThan(0);
});

test("the words of a row share one line, and its strokes start under them", () => {
  const { rows } = fitLine({
    ...stageWindows[3],
    syllables: line("order-holy-basil"),
    firstRow: 5,
  });
  for (const { size } of rows) {
    expect(size.wordsTop).toBe(rows[0]?.size.wordsTop);
    expect(size.strokesTop + size.high).toBeLessThan(size.rowHeight);
  }
});

test("every line has only letters of a known width, and no word wider than a phone row", () => {
  const lines = [
    ...phrases.flatMap(({ lines: spoken, replyVariants }) => [
      ...Object.values(spoken),
      ...replyVariants.flatMap((reply) => Object.values(reply.lines)),
    ]),
    ...prices.flatMap(({ lines: spoken }) => Object.values(spoken)),
    ...dishes.flatMap(({ sentences }) => Object.values(sentences)),
  ];
  expect(lines.length).toBeGreaterThan(0);
  expect(lines.flatMap(({ syllables }) => lineFaults(syllables))).toEqual([]);
});

function stageOf(name: string): StageWindow {
  const stage = stageWindows.find((candidate) => candidate.name === name);
  if (stage === undefined) throw new Error(`no window ${name}`);
  return stage;
}

function line(id: string): readonly Syllable[] {
  const card = frozenPack.phrases.find((phrase) => phrase.id === id);
  if (card === undefined) throw new Error(`the pack has no ${id}`);
  return card.lines.male.syllables;
}
