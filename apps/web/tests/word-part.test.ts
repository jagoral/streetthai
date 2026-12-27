import {
  createContentCatalog,
  lineWords,
  voices,
  type PhraseLine,
  type TopicPhrase,
  type VendorLine,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { wordPart } from "../src/features/phrases/word-part.ts";

const library = createContentCatalog("user-testing", committedLibrary);

test("the first word of a line is heard from before its measured start", async () => {
  const { lines } = await cardOf("dont-understand");
  expect(lines.male.clip?.timing?.starts[0]).toBe(0.38);
  expect(partsOf(lines.male)[0]?.from).toBeCloseTo(0.18);
});

test("a word whose last letter the alignment gave no length is heard to its end", async () => {
  const { replyVariants } = await cardOf("cut-it-up");
  const big = replyVariants[1]?.lines.female;
  expect(big && partsOf(big)[1]).toEqual({ from: 0.56, to: 1.18 });
});

test("no word of the library takes in the word before it, starts late or ends elsewhere", async () => {
  const words = (await linesOfTheLibrary()).flatMap((line) => {
    const { starts = [], ends = [] } = line.clip?.timing ?? {};
    return lineWords(line).map(({ from, syllables }, index) => {
      const start = starts[from] ?? Number.NaN;
      const part = partsOf(line)[index];
      expect(part?.to).toBe(ends[from + syllables.length - 1]);
      const earlier = start - (part?.from ?? Number.NaN);
      expect(earlier).toBeGreaterThanOrEqual(0);
      expect(earlier).toBeLessThan(0.201);
      return { start, before: ends[from - 1], from: part?.from ?? Number.NaN };
    });
  });
  const [first, later] = [
    words.filter(({ before }) => before === undefined),
    words.filter(({ before }) => before !== undefined),
  ];
  expect(first.length).toBeGreaterThan(1_000);
  expect(first.filter(({ start, from }) => from > Math.max(0, start - 0.199))).toEqual([]);
  const earlier = later.filter(({ start, from }) => from < start);
  expect(earlier.length).toBeGreaterThan(100);
  expect(earlier.filter(({ from, before = 0 }) => from - before < 0.149)).toEqual([]);
  const same = later.filter(({ start, from }) => from === start);
  expect(same.filter(({ start, before = 0 }) => start - before > 0.151)).toEqual([]);
});

test("a clip without times and the Learner's own word have no part", async () => {
  const { lines } = await cardOf("dont-understand");
  const { url = "", timing } = lines.male.clip ?? {};
  const [word] = lineWords(lines.male);
  if (word === undefined || timing === undefined) throw new TypeError("no timed word");
  expect(wordPart({ url, source: "preview" }, word)).toBeUndefined();
  expect(wordPart(undefined, word)).toBeUndefined();
  const own = word.syllables.map((syllable) => ({ ...syllable, ownScale: 0.8 }));
  expect(wordPart(lines.male.clip, { ...word, syllables: own })).toBeUndefined();
});

function partsOf(line: PhraseLine | VendorLine) {
  return lineWords(line).map((word) => wordPart(line.clip, word));
}

async function cardOf(id: string): Promise<TopicPhrase> {
  const card = await library.getPhrase(id);
  if (card === undefined) throw new TypeError(`no phrase ${id}`);
  return card;
}

/** The lines of every phrase and of its replies, in both voices. */
async function linesOfTheLibrary() {
  const cards = await Promise.all(library.phrases.map(({ id }) => cardOf(id)));
  return cards.flatMap(({ lines, replyVariants }) =>
    [lines, ...replyVariants.map((reply) => reply.lines)].flatMap((said) =>
      voices.map((voice) => said[voice]),
    ),
  );
}
