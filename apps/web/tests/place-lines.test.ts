import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { phrasePlace, phrasePlaces, placeFinder } from "@streetthai/content/phrase-places";
import { expect, test } from "vitest";
import { byPlace, linesOfPlace, placeEnd } from "../src/features/phrases-place/place-lines.ts";

const content = createContentCatalog("internal", committedLibrary);
const { wordSets } = await content.loadLists();
const library = {
  placeOf: placeFinder({ ...content, wordSets }),
  accessOf: (id: string) => content.phrases.find((phrase) => phrase.id === id)?.access,
};
const nobodys = { learned: [], taught: new Set<string>(), byTalk: new Set<string>() };
const own = (...learned: readonly string[]) => ({
  learned,
  taught: new Set(learned),
  byTalk: new Set(learned),
});

test("rule 5: a line under Your lines does not stand in a group below", () => {
  const { yours, groups } = linesOfPlace(phrasePlace("eat"), own("have-this-one"), library);
  expect(yours).toEqual(["have-this-one"]);
  expect(groups.flatMap(({ phrases }) => phrases)).not.toContain("have-this-one");
  for (const place of phrasePlaces) {
    const all = linesOfPlace(place, own("how-much", "say-that-again", "help-me"), library);
    const shown = [...all.yours, ...all.groups.flatMap(({ phrases }) => phrases)];
    expect(new Set(shown).size).toBe(shown.length);
  }
});

test("rule 5: a helper that is learned stands under Your lines wherever it helps", () => {
  const eat = linesOfPlace(phrasePlace("eat"), own("how-much", "say-that-again"), library);
  expect(eat.yours).toEqual(["how-much", "say-that-again"]);
  expect(eat.groups.flatMap(({ phrases }) => phrases)).toContain("speak-slowly");
  expect(linesOfPlace(phrasePlace("people"), own("how-much"), library).yours).toEqual([]);
});

test("rule 3: Help keeps its five lines on top, also when they are learned", () => {
  const help = linesOfPlace(phrasePlace("help"), own("help-me", "core-hurts-a-lot"), library);
  expect(help.groups).toHaveLength(1);
  expect(help.groups[0]?.phrases).toHaveLength(5);
  expect(help.yours).toEqual(["core-hurts-a-lot"]);
});

test("rule 4: a line of the Thailand Pass that a talk has taught once stands under Your lines", () => {
  const taught = new Set(["iced-coffee", "no-chili"]);
  const { yours, groups } = linesOfPlace(phrasePlace("eat"), { learned: [], taught }, library);
  expect(yours).toEqual(["iced-coffee"]);
  expect(groups.flatMap(({ phrases }) => phrases)).toContain("no-chili");
});

test("rule 29: a door with own lines says how many and has no lock", () => {
  const room = phrasePlace("room");
  const five = own(
    "core-broken-again",
    "core-doing-laundry-today",
    "core-very-good",
    "core-reading-a-book",
    "core-tired-want-to-rest",
  );
  expect(placeEnd(room, five, library, false)).toEqual({ text: "5 yours", isLocked: false });
  expect(placeEnd(room, nobodys, library, false)).toEqual({ text: "Pass", isLocked: true });
  expect(placeEnd(phrasePlace("out"), nobodys, library, false)).toEqual({
    text: "1 free line",
    isLocked: true,
  });
});

test("rule 29: phrases that need the Thailand Pass and that no talk has taught open no door", () => {
  const inTopics = { ...own("aircon-not-cold", "cant-sleep"), byTalk: new Set<string>() };
  expect(linesOfPlace(phrasePlace("room"), inTopics, library).yours).toHaveLength(2);
  expect(placeEnd(phrasePlace("room"), inTopics, library, false)).toEqual({
    text: "Pass",
    isLocked: true,
  });
});

test("a place says nothing with the Pass, with enough for free, and while the access is not known", () => {
  const open = { text: undefined, isLocked: false };
  expect(placeEnd(phrasePlace("room"), nobodys, library, true)).toEqual(open);
  expect(placeEnd(phrasePlace("room"), nobodys, library, undefined)).toEqual(open);
  expect(placeEnd(phrasePlace("eat"), nobodys, library, false)).toEqual(open);
  expect(placeEnd(phrasePlace("words"), nobodys, library, false)).toEqual(open);
});

test("rule 6: the learned lines in the order of the places are as many as before, each once", () => {
  const learned = ["how-much", "core-lots-of-cars", "not-spicy", "word-mango", "gone-long-ago"];
  const parts = byPlace(learned, phrasePlaces, library.placeOf);
  expect(parts.map(({ title }) => title)).toEqual([
    "Eat and drink",
    "Get around",
    "Buy and pay",
    undefined,
  ]);
  expect(parts.flatMap(({ ids }) => ids).toSorted()).toEqual(learned.toSorted());
});
