import { expect, test } from "vitest";
import { countFound, findWords } from "../src/features/words/find-words.ts";
import { wordSections } from "../src/features/words/word-sections.ts";
import { manySetsCatalog, wordSetCatalog } from "./word-set-library.ts";

const { wordSets: sets, topics } = wordSetCatalog;

test("it looks from the second letter, at the start of any word, in words and in names", () => {
  expect(find("c")).toBeUndefined();
  expect(find(" c ")).toBeUndefined();
  expect(find("co")).toEqual({ words: ["coconut", "orange (colour)"], sets: ["Colours"] });
  expect(find("nut")).toEqual({ words: [], sets: [] });
  expect(find("blue")?.words).toEqual(["dark blue", "sky blue"]);
});

test("large letters, accents, brackets and spaces make no difference", () => {
  expect(find("  RAMBÚ ")?.words).toEqual(["rambutan"]);
  expect(find("orange (fr")?.words).toEqual(["orange (fruit)"]);
  expect(find("orange fr")?.words).toEqual(["orange (fruit)"]);
  expect(find("dark  bl")?.words).toEqual(["dark blue"]);
  expect(find("()")).toBeUndefined();
});

test("a word that begins with the letters comes first, and one that fits only in its explanation last", () => {
  const [fruits] = sets.filter(({ id }) => id === "fruits");
  const words = ["person (for counting)", "black coffee", "coconut"].map((meaning) => ({
    id: meaning,
    meaning,
  }));
  const found = fruits && findWords([{ ...fruits, words }], "co");
  expect(found?.words.map(({ word }) => word.meaning)).toEqual([
    "coconut",
    "black coffee",
    "person (for counting)",
  ]);
});

test("the count leaves out a part without a result", () => {
  expect(["coc", "co", "blue", "fruit", "zz"].map(count)).toEqual([
    "1 word",
    "2 words, 1 set",
    "2 words",
    "1 word, 1 set",
    "",
  ]);
});

test("from 20 sets the names of the Topics stand over them, the free ones first, for everybody", () => {
  const { wordSets: many } = manySetsCatalog;
  expect(many).toHaveLength(20);
  const [free, paid] = [undefined, { hasPaidAccess: true, passEndedAt: null }].map((access) =>
    wordSections(many, topics, access),
  );
  expect(free).toEqual(paid);
  const titleOf = (setId: string) =>
    topics.find(({ id }) => id === sets.find((set) => set.id === setId)?.topicId)?.title;
  expect(free?.[0]?.heading).toBe(titleOf("numbers"));
  expect(free?.map(({ heading }) => heading)).toContain(titleOf("fruits"));
  expect(free?.flatMap((section) => section.sets)).toHaveLength(20);
  expect(wordSections(many.slice(1), topics, undefined).map(({ heading }) => heading)).toEqual([
    "Free",
    "With the Thailand Pass",
  ]);
});

function find(text: string) {
  const found = findWords(sets, text);
  return (
    found && {
      words: found.words.map(({ word }) => word.meaning),
      sets: found.sets.map(({ title }) => title),
    }
  );
}

function count(text: string): string {
  return countFound(findWords(sets, text) ?? { words: [], sets: [] });
}
