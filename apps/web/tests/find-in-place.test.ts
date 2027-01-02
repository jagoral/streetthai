import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import {
  countFoundInPlace,
  findInPlace,
  hasNothing,
  oftenLookedFor,
  suggestionFor,
  type OwnSearch,
} from "../src/features/phrases-place/find-in-place.ts";
import { practicesOf } from "../src/features/phrases-place/practices.ts";
import { findWords } from "../src/features/words/find-words.ts";

const content = createContentCatalog("internal", committedLibrary);
const { dishes, wordSets } = await content.loadLists();
const replies = await content.loadReplyMeanings();
const buildUps = content.topics.flatMap(({ scenes }) => scenes.flatMap((scene) => scene.buildUps));
const free = new Set(content.phrases.filter(({ access }) => access === "free").map(({ id }) => id));

function find(text: string, own: OwnSearch["own"] = []) {
  const where = {
    sets: wordSets,
    phrases: content.phrases,
    topics: content.topics,
    dishes,
    hasSoundIntro: true,
    hasPrices: true,
  };
  const found = findWords(where, text);
  if (found === undefined) throw new Error(`${text} is too short`);
  return findInPlace(found, text, {
    own,
    replies,
    buildUps,
    practices: practicesOf(content),
    isOpen: (id) => free.has(id) || own.some((line) => line.id === id),
  });
}

test("the own lines stand first and in no other group, a line of a Core Word too", () => {
  const own = [
    { id: "not-spicy", meaning: "Not spicy, please." },
    { id: "core-delicious-but-spicy", meaning: "It's delicious but spicy." },
    { id: "core-too-sweet", meaning: "It's too sweet." },
  ];
  const { yours, phrases } = find("spicy", own);
  expect(yours).toEqual(["not-spicy", "core-delicious-but-spicy"]);
  expect(phrases.map(({ phrase }) => phrase.id)).not.toContain("not-spicy");
});

test("the phrases that open stand before those with a lock", () => {
  const gates = find("spicy").phrases.map(({ phrase }) => free.has(phrase.id));
  expect(gates).toContain(true);
  expect(gates).toContain(false);
  expect(gates).toEqual(gates.toSorted((one, other) => Number(other) - Number(one)));
});

test("the replies are found, each with the id of its line, and those that need the Thailand Pass come last", () => {
  const found = find("spicy").replies;
  expect(found.map(({ id }) => id)).toContain("not-spicy#1");
  expect(found.every(({ phraseId, isOpen }) => free.has(phraseId) === isOpen)).toBe(true);
  expect(found.at(0)?.isOpen).toBe(true);
  expect(found.at(-1)?.isOpen).toBe(false);
  expect(hasNothing(find("traffic"))).toBe(false);
});

test("an own reply stands only under the own lines", () => {
  const { yours, replies: found } = find("spicy", [{ id: "not-spicy#1", meaning: "Not spicy" }]);
  expect(yours).toContain("not-spicy#1");
  expect(found.map(({ id }) => id)).not.toContain("not-spicy#1");
});

test("practice is found: prices and the drinks stall for price, and a Build-up by its verb", () => {
  expect(find("price").practices.map(({ id }) => id)).toEqual(["prices", "stall"]);
  expect(find("listen").practices).toHaveLength(3);
  expect(find("eat").buildUps.map(({ meaning }) => meaning)).toContain("eat");
});

test("everything that people often look for is found", () => {
  const without = oftenLookedFor.filter((word) => hasNothing(find(word)));
  expect(without).toEqual([]);
  expect(countFoundInPlace(find("spicy"))).toMatch(/phrases?, .*answers?/);
});

test("a text that finds nothing gets a word that does, and a place", () => {
  expect(hasNothing(find("dentist"))).toBe(true);
  expect(suggestionFor("Dentist")).toMatchObject({ word: "doctor", place: "help" });
  expect(suggestionFor("denti")).toMatchObject({ word: "doctor" });
  for (const text of ["quantum", "cabbage", "robe", "ro"]) {
    expect(suggestionFor(text)).toBeUndefined();
  }
  const words = ["dentist", "thief", "uber", "hostel", "bargain"];
  const suggested = words.map((text) => suggestionFor(text)?.word ?? "");
  expect(suggested.filter((word) => hasNothing(find(word)))).toEqual([]);
});
