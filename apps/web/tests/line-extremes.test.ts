import { createContentCatalog, type Syllable } from "@streetthai/content";
import { lineWidth, phraseSizes, type Tone } from "@streetthai/ui";
import { expect, test } from "vitest";
import { lineExtremes, wordsOf, type NamedLine } from "./line-extremes.ts";

const narrowestRow = 312;

test("the extremes are the longest line, the widest word and the closest meeting of each two tones", () => {
  const lines = [
    line("longest", "maa maa maa maa maa maa"),
    line("widest word", "maa-maa-maa maa"),
    line("wide pair", "mâak nʉ̀ng"),
    line("close pair", "mâi mài"),
    line("ordinary", "maa maak"),
  ];
  expect(lineExtremes(lines).map(({ name }) => name)).toEqual([
    "longest",
    "widest word",
    "close pair",
  ]);
});

test("every word of every committed line fits one row of a 360px phone at the smallest size", async () => {
  const catalog = createContentCatalog("internal");
  const [phrases, dishes, prices] = await Promise.all([
    catalog.listPhrases(),
    catalog.listDishes(),
    catalog.listPrices(),
  ]);
  const committed = [
    ...phrases.flatMap(({ lines, replyVariants }) => [
      ...Object.values(lines),
      ...replyVariants.flatMap((reply) => Object.values(reply.lines)),
    ]),
    ...dishes.flatMap(({ sentences }) => Object.values(sentences)),
    ...prices.flatMap(({ lines }) => Object.values(lines)),
  ];
  expect(committed.length).toBeGreaterThan(0);
  const wrong = committed
    .flatMap(({ syllables }) => wordsOf(syllables))
    .filter((word) => lineWidth(word) * phraseSizes.list.word > narrowestRow)
    .map((word) => word.map(({ soundSpelling }) => soundSpelling).join("-"));
  expect(wrong).toEqual([]);
});

function line(name: string, spelled: string): NamedLine {
  const syllables = spelled.split(" ").flatMap((word) =>
    word.split("-").map((soundSpelling, index, all) => ({
      soundSpelling,
      tone: toneOf(soundSpelling),
      joinsNext: index < all.length - 1,
    })),
  ) satisfies Syllable[];
  return { name, syllables };
}

function toneOf(soundSpelling: string): Tone {
  const mark = soundSpelling.normalize("NFD").match(/\p{M}/u)?.[0];
  return mark === undefined ? "mid" : mark === "\u0300" ? "low" : "falling";
}
