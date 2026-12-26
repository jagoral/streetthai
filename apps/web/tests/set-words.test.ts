import { expect, test } from "vitest";
import {
  closingTitle,
  countSetWords,
  countSetsAndFree,
  hasLanes,
  letterParts,
  noteParts,
  rowLabel,
} from "../src/features/words/set-words.ts";
import { swatches } from "../src/features/words/swatches.ts";
import { wordSetCatalog, wordSetPacks } from "./word-set-library.ts";

test("the last row names the word that the phrase says, or no word", () => {
  const titles = wordSetCatalog.wordSets.map(closingTitle);
  expect(titles).toEqual([
    "Use “two” in a phrase",
    "Use “mango” in a phrase",
    "Use “red” in a phrase",
    "Use “seven in the evening” in a phrase",
  ]);
  const { saidWordId: _saidWordId, ...set } = setOf("fruits");
  expect(closingTitle(set)).toBe("Use a word in a phrase");
});

test("a count of one word has no s", () => {
  const { words } = setOf("fruits");
  expect(countSetWords({ words })).toBe("11 words");
  expect(countSetWords({ words: words.slice(0, 1) })).toBe("1 word");
});

test("the count of sets says how many are free, unless all or none are or the Learner has the Pass", () => {
  const [free, paid] = [{ access: "free" }, { access: "pass" }] as const;
  const noPass = { hasPaidAccess: false, passEndedAt: null };
  expect(countSetsAndFree([free, paid, paid], undefined)).toBe("3 sets, 1 free");
  expect(countSetsAndFree([free, paid, paid], noPass)).toBe("3 sets, 1 free");
  expect(countSetsAndFree([free, paid, paid], { ...noPass, hasPaidAccess: true })).toBe("3 sets");
  expect(countSetsAndFree([free, free], undefined)).toBe("2 sets");
  expect(countSetsAndFree([paid], undefined)).toBe("1 set");
});

test("the special letters stand in one sentence", () => {
  expect(joined(["ɛ"])).toBe("ɛ");
  expect(joined(["ɛ", "ɔ"])).toBe("ɛ and ɔ");
  expect(joined(["ʉ", "ɛ", "ə"])).toBe("ʉ, ɛ and ə");
});

test("a screen reader hears the English of a word and each syllable with its tone", () => {
  const mango = wordsOfPack("fruits").find(({ id }) => id === "word-mango");
  expect(rowLabel("mango", mango?.lines.male.syllables ?? [])).toBe(
    "mango, má high tone, mûang falling tone",
  );
});

test("only the Sound Spelling in a note has a tone", () => {
  const note = "Every name starts with sǐi, “colour”.";
  expect(noteParts(note, wordsOfPack("colours")).filter(({ tone }) => tone !== undefined)).toEqual([
    { text: "sǐi", tone: "rising" },
  ]);
  expect(
    noteParts(note, wordsOfPack("colours"))
      .map(({ text }) => text)
      .join(""),
  ).toBe(note);
  expect(noteParts(note, []).filter(({ tone }) => tone !== undefined)).toEqual([]);
});

test("a set stands in lanes unless one Thai word is wider than its lane", () => {
  const sets = wordSetCatalog.wordSets.map(({ id }) => id);
  expect(sets.filter((id) => !hasLanes(wordsOfPack(id)))).toEqual([]);
  const [mango] = wordsOfPack("fruits");
  if (mango === undefined) throw new TypeError("no mango");
  const { male } = mango.lines;
  const syllables = [...male.syllables, ...male.syllables, ...male.syllables].map((syllable) => ({
    ...syllable,
    joinsNext: true,
  }));
  const long = { ...mango, lines: { male: { ...male, syllables }, female: mango.lines.female } };
  expect(hasLanes([long])).toBe(false);
});

test("every colour of the set Colours has a swatch, and no other word has one", () => {
  const words = wordSetPacks.flatMap((pack) => pack.words);
  const colours = wordsOfPack("colours").map(({ id }) => id);
  expect(words.filter(({ id }) => id in swatches).map(({ id }) => id)).toEqual(colours);
  expect(Object.keys(swatches).toSorted()).toEqual(colours.toSorted());
});

function joined(letters: Parameters<typeof letterParts>[0]): string {
  return letterParts(letters)
    .map(({ before, letter }) => before + letter)
    .join("");
}

function setOf(id: string) {
  const set = wordSetCatalog.wordSets.find((one) => one.id === id);
  if (set === undefined) throw new TypeError(`the fixture has no ${id}`);
  return set;
}

function wordsOfPack(id: string) {
  return wordSetPacks.find((pack) => pack.id === id)?.words ?? [];
}
