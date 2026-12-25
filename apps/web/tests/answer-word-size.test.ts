import { spokenWords, lineWidth } from "@streetthai/ui";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { answersOf } from "../src/features/answer-drill/answer-questions.ts";
import { answerWordSize } from "../src/features/answer-drill/answer-word-size.ts";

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
  expect(sizeIn(90)).toBeGreaterThanOrEqual(20);
});
