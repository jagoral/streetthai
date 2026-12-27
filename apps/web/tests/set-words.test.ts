import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import {
  closingTitle,
  countSetsAndFree,
  countSetWords,
  groupsOf,
  hasLanes,
  hasVerbUses,
  keepWordWhole,
  letterParts,
  isInsideThai,
  noteParts,
  rowsInTwoColumns,
  rowLabel,
} from "../src/features/words/set-words.ts";
import { swatches } from "../src/features/words/swatches.ts";
import { wholeSets, wordSetCatalog, wordSetPacks } from "./word-set-library.ts";

test("the last row names the word that the phrase says, or no word", () => {
  const titles = wholeSets.map(closingTitle);
  expect(titles).toEqual([
    "Use “two” in a phrase",
    "Use “seven in the evening” in a phrase",
    "Use “mango” in a phrase",
    "Use “red” in a phrase",
  ]);
  const { saidWordId: _saidWordId, ...set } = setOf("fruits");
  expect(closingTitle(set)).toBe("A phrase for these words");
});

test("the last row names the word without the note in brackets after it", () => {
  const set = setOf("fruits");
  const [word] = set.words;
  if (word === undefined) throw new Error("Fruit has no words");
  const titleOf = (meaning: string) =>
    closingTitle({ ...set, words: [{ ...word, meaning }], saidWordId: word.id });
  expect(titleOf("bottle (of a drink)")).toBe("Use “bottle” in a phrase");
  expect(titleOf("old (things, not people)")).toBe("Use “old” in a phrase");
  expect(titleOf("seven in the evening")).toBe("Use “seven in the evening” in a phrase");
});

test("a count of one word has no s", () => {
  expect(countSetWords(setOf("fruits"))).toBe("11 words");
  expect(countSetWords({ wordCount: 1 })).toBe("1 word");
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

test.each([
  ["a mark on the letters", "Every name starts with sǐi, “colour”.", "sǐi rising"],
  ["no word of the set", "Say mâi in front: mâi yài, not big.", "mâi falling|mâi falling|yài low"],
  ["no mark", "To be: bpen kruu, a teacher. Say pîi.", "bpen mid|kruu mid|pîi falling"],
  ["no mark beside a hyphen", "mee-sǎa for April", "mee mid|sǎa rising"],
  ["an English word with an accent", "In a café, a sauté or a purée. Say yen.", "yen mid"],
  ["no Thai", "Two well-known shops, a man and a 7-Eleven.", ""],
])("the Sound Spelling in a note has its tone: %s", (_rule, note, expected) => {
  const parts = noteParts(note);
  expect(
    parts.flatMap(({ text, tone }) => (tone === undefined ? [] : [`${text} ${tone}`])).join("|"),
  ).toBe(expected);
  expect(parts.map(({ text }) => text).join("")).toBe(note);
});

test("no line of a note ends inside a Thai word", () => {
  const shown = noteParts("Say mee-sǎa, April.").map(({ text }) => keepWordWhole(text));
  expect(shown.join("")).toBe("Say mee-\u2060sǎa, April.");
});

test("the sets that show lines under their words are the ones that have such lines", async () => {
  const { loadLists, getVerbUses } = createContentCatalog("internal", committedLibrary);
  const { wordSets } = await loadLists();
  const withLines = await Promise.all(
    wordSets.map(async ({ id, words }) => {
      const uses = await Promise.all(words.map((word) => getVerbUses(word.id)));
      return uses.flat().length > 0 ? [id] : [];
    }),
  );
  expect(withLines.flat()).toEqual(wordSets.map(({ id }) => id).filter(hasVerbUses));
});

test("the groups of Hobbies hold all its words once, and no group is parted between two columns", async () => {
  const hobbies = await committedSet("free-time-activities");
  const groups = groupsOf(hobbies);
  expect(groups.map(({ title }) => title)).toEqual([
    "Going out",
    "Music and films",
    "Sport",
    "Games, cooking, books and photos",
  ]);
  expect(groups.map(({ from }) => from)).toEqual([0, ...groups.slice(0, -1).map(({ to }) => to)]);
  expect(groups.at(-1)?.to).toBe(hobbies.words.length);
  expect(groups.map(({ from }) => from)).toContain(rowsInTwoColumns(hobbies));
});

test("a set without groups is one group without a name, in two halves", () => {
  const fruit = setOf("fruits");
  expect(groupsOf(fruit)).toEqual([{ title: undefined, from: 0, to: 11 }]);
  expect(rowsInTwoColumns(fruit)).toBe(6);
});

test("every Thai syllable in the notes of the library has a tone", async () => {
  const { loadLists, loadWordSet } = createContentCatalog("internal", committedLibrary);
  const { wordSets } = await loadLists();
  const packs = await Promise.all(wordSets.map(({ id }) => loadWordSet(id)));
  const midInWords = new Set(
    packs
      .flatMap((words) => words ?? [])
      .flatMap(({ lines }) => lines.male.syllables)
      .flatMap(({ soundSpelling, tone }) => (tone === "mid" ? [soundSpelling] : [])),
  );
  const english = new Set(["a", "an", "in", "man", "not", "to"]);
  const plain = wordSets
    .flatMap(({ note = "" }) => noteParts(note))
    .flatMap(({ text, tone }) => (tone === undefined && midInWords.has(text) ? [text] : []));
  expect(plain.filter((text) => !english.has(text))).toEqual([]);
});

test("no line of a note ends between two Thai words that are said together", () => {
  const parts = noteParts("Say chɔ̂ɔp, like, before the hobby, or mâi chɔ̂ɔp, don't like.");
  const kept = parts.flatMap((_, index) =>
    isInsideThai(parts, index) ? [[parts[index - 1]?.text, parts[index + 1]?.text]] : [],
  );
  expect(kept).toEqual([["mâi", "chɔ̂ɔp"]]);
});

test("no English word in the notes of the library has a tone", async () => {
  const { wordSets } = await createContentCatalog("internal", committedLibrary).loadLists();
  const inBothLanguages = new Set(["pan", "gin", "wan", "lung", "yen"]);
  const said = wordSets.flatMap(({ id, note = "" }) =>
    noteParts(note)
      .filter(({ text, tone }) => tone !== undefined && inBothLanguages.has(text))
      .map(({ text }) => `${id}: ${text}`),
  );
  expect(said.toSorted()).toEqual([
    "building-numbers: pan",
    "days: wan",
    "everyday-actions: gin",
    "family: lung",
    "i-you-we: lung",
    "weather-and-nature: yen",
  ]);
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

async function committedSet(id: string) {
  const { wordSets } = await createContentCatalog("internal", committedLibrary).loadLists();
  const set = wordSets.find((one) => one.id === id);
  if (set === undefined) throw new TypeError(`the library has no ${id}`);
  return set;
}

function setOf(id: string) {
  const set = wholeSets.find((one) => one.id === id);
  if (set === undefined) throw new TypeError(`the fixture has no ${id}`);
  return set;
}

function wordsOfPack(id: string) {
  return wordSetPacks.find((pack) => pack.id === id)?.words ?? [];
}
