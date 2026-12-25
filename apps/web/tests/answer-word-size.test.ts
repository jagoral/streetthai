import { spokenWords, lineWidth } from "@streetthai/ui";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { answersOf } from "../src/features/answer-drill/answer-questions.ts";
import {
  answerWordSize,
  spaceBeforeLastTwo,
} from "../src/features/answer-drill/answer-word-size.ts";

/** A row on a phone of 320 px, and the same with text at 200%. */
const small = 272;
const smallWithLargeText = 112;

test("every word fits a row of a small phone, and every syllable also with text at 200%", async () => {
  const { topics, loadTopic } = createContentCatalog("internal", committedLibrary);
  const loaded = await Promise.all(topics.map(({ id }) => loadTopic(id)));
  const lines = loaded
    .flatMap((topic) => topic?.phrases ?? [])
    .flatMap(answersOf)
    .flatMap(({ lines: said }) => Object.values(said));
  const tooWide = lines.filter(({ syllables }) => {
    const sizeIn = (width: number) =>
      answerWordSize({ syllables, meanings: [], width, largest: 30 });
    return (
      spokenWords(syllables).some((word) => lineWidth(word) * sizeIn(small) > small) ||
      syllables.some((one) => lineWidth([one]) * sizeIn(smallWithLargeText) > smallWithLargeText)
    );
  });
  expect(lines.length).toBeGreaterThan(500);
  expect(tooWide).toEqual([]);
});

test("an answer that fits one row at a smaller size stays on one row", () => {
  const syllables = ["bpai", "nǎi"].map((soundSpelling) => ({
    soundSpelling,
    tone: "mid" as const,
    joinsNext: false,
  }));
  const sizeIn = (width: number) =>
    answerWordSize({ syllables, meanings: [20, 40], width, largest: 30 });
  expect(sizeIn(342)).toBe(30);
  expect(sizeIn(90)).toBeLessThan(30);
  expect(sizeIn(90)).toBeGreaterThanOrEqual(17);
});

test("a last word that would stand alone takes the word before it along, on every number of rows", () => {
  expect(spaceOf(4, 320)).toBe(70);
  expect(spaceOf(7, 320)).toBe(70);
  expect(spaceOf(3, 205)).toBe(55);
  expect(spaceOf(4, 420)).toBeUndefined();
  expect(spaceOf(4, 220)).toBeUndefined();
  expect(spaceOf(4, 180)).toBeUndefined();
});

function spaceOf(count: number, width: number) {
  const syllable = { soundSpelling: "bpai", tone: "mid", joinsNext: false } as const;
  const syllables = Array.from({ length: count }, () => syllable);
  return spaceBeforeLastTwo({ syllables, meanings: syllables.map(() => 90), width }, 21);
}
