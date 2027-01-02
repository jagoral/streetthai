import { expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import { createContentCatalog, freeTopics } from "../index.ts";
import {
  helperPhrases,
  phrasePlace,
  phrasePlaces,
  placeFinder,
  type PhrasePlaceId,
} from "../phrase-places.ts";
import { talkLineMeanings } from "../talk-lines.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const { wordSets } = await catalog.loadLists();
const placeOf = placeFinder({ ...catalog, wordSets });
const isFree = (id: string) => catalog.phrases.find((one) => one.id === id)?.access === "free";

const phrasesIn = (id: PhrasePlaceId) =>
  phrasePlace(id).groups.flatMap(({ phrases }) => phrases.filter((one) => placeOf(one) === id));

test("rule 1: every free phrase stands in one group of one place, and a helper may stand in others too", () => {
  const homes = phrasePlaces.flatMap(({ id }) => phrasesIn(id));
  const free = catalog.phrases.filter(({ access }) => access === "free").map(({ id }) => id);
  expect(homes.toSorted()).toEqual(free.toSorted());
  const elsewhere = phrasePlaces.flatMap(({ id, groups }) =>
    groups.flatMap(({ phrases }) => phrases.filter((one) => placeOf(one) !== id)),
  );
  expect(new Set(elsewhere)).toEqual(new Set(helperPhrases));
});

test("rule 1: every Topic of the Thailand Pass and every Word Set stands in exactly one place", () => {
  const paid = catalog.topics.filter(({ access }) => access === "pass").map(({ id }) => id);
  const topics = phrasePlaces.flatMap((place) => place.topics);
  expect(topics.toSorted()).toEqual(paid.toSorted());
  const sets = phrasePlaces.flatMap((place) => place.wordSets);
  const homesOf = (set: string) => sets.filter((one) => one === set).length;
  expect(wordSets.filter(({ id }) => homesOf(id) !== 1).map(({ id }) => id)).toEqual([]);
  expect(catalog.topics.length - paid.length).toBe(freeTopics.length);
});

test("rule 1: every phrase of the library has a place, as `not-spicy` has Eat and drink", () => {
  expect(catalog.phrases.filter(({ id }) => placeOf(id) === undefined)).toEqual([]);
  expect(placeOf("not-spicy")).toBe("eat");
  expect(
    phrasePlaces.filter(({ groups }) => groups.some((g) => g.phrases.includes("not-spicy"))),
  ).toHaveLength(1);
  expect(placeOf("iced-coffee")).toBe("eat");
});

test("a line that a talk names has a place too: a reply, a word, a dish, a price and a Core Word", () => {
  const unplaced = Object.keys(talkLineMeanings).filter((id) => placeOf(id) === undefined);
  expect(unplaced).toEqual([]);
  expect(["eaten-yet#2", "word-mango", "dish-moo-ping", "baht-15"].map(placeOf)).toEqual([
    "people",
    "eat",
    "eat",
    "buy",
  ]);
  expect(placeOf("core-lots-of-cars")).toBe("around");
  expect(placeOf("gone-long-ago")).toBeUndefined();
});

test("rule 3: the lines on Help are free, and a place with the Word Sets alone names no phrase", () => {
  const help = phrasesIn("help");
  expect(help).toEqual([
    "help-me",
    "call-an-ambulance",
    "to-hospital",
    "call-the-police",
    "im-lost",
  ]);
  expect(help.every(isFree)).toBe(true);
  expect(phrasePlace("words").groups).toEqual([]);
});

test("the free Word Sets of a place stand before those of the Thailand Pass", () => {
  const access = new Map(wordSets.map((set) => [set.id, set.access]));
  const mixed = phrasePlaces.filter((place) => {
    const kinds = place.wordSets.map((id) => access.get(id));
    return kinds.lastIndexOf("free") > kinds.indexOf("pass") && kinds.includes("pass");
  });
  expect(mixed.map(({ id }) => id)).toEqual([]);
});
