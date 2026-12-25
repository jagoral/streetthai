import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { extraDishWords, extraWords } from "../src/features/words/extra-words.ts";
import { findWords, isNothing } from "../src/features/words/find-words.ts";

const {
  wordSets: sets,
  phrases,
  topics,
  dishes,
} = createContentCatalog("internal", committedLibrary);

/** What beginners type, most of it from the learner tests, and the phrase that has to come first. */
const searches: readonly (readonly [typed: string, phraseId: string])[] = [
  ["toilet", "where-toilet"],
  ["where is the toilet", "where-toilet"],
  ["Where's the bathroom?", "where-toilet"],
  ["taxi", "stop-here"],
  ["taxi driver", "stop-here"],
  ["driver", "stop-here"],
  ["stop", "stop-here"],
  ["pull over", "stop-here"],
  ["petrol station", "fill-it-up"],
  ["where is the gas station", "fill-it-up"],
  ["less sugar", "less-sweet"],
  ["no spice", "not-spicy"],
  ["spicy no", "not-spicy"],
  ["not too spicy", "less-spicy"],
  ["can i pay by card", "pay-by-card"],
  ["too expensive", "bit-expensive"],
  ["slow down", "drive-slower"],
  ["how do i get there", "how-to-get-there"],
  ["free", "free-tonight"],
  ["no sugar", "no-sugar"],
  ["no spicy", "not-spicy"],
  ["without chili", "no-chili"],
  ["can i have water", "bottle-of-water"],
  ["bill", "check-bill"],
  ["how much", "how-much"],
  ["how much is this", "how-much"],
  ["pay", "pay-by-scan"],
  ["credit card", "pay-by-card"],
  ["doctor", "to-hospital"],
  ["i need a doctor", "to-hospital"],
  ["emergency", "help-me"],
  ["i am sick", "dont-feel-well"],
  ["i'm lost", "im-lost"],
  ["i cannot", "i-cant"],
  ["i do not understand", "dont-understand"],
  ["what is your name", "whats-your-name"],
  ["my name is", "my-name-sam"],
  ["how are you", "hows-it-going"],
  ["good morning", "hello"],
  ["thank you very much", "thank-you-so-much"],
  ["what is this", "whats-this"],
  ["bus station", "where-bus-stop"],
  ["invoice", "receipt-please"],
  ["table for four", "for-four-people"],
  ["my friend is sick", "my-friend-is-ill"],
  ["booking", "have-a-booking"],
  ["where can i buy a sim card", "sim-card"],
];

test.each(searches)("“%s” finds %s first", (typed, id) => {
  expect(phraseIds(typed)[0]).toBe(id);
});

test.each([
  ["som tam", "som-tam"],
  ["somtam", "som-tam"],
  ["papaya salad", "som-tam"],
  ["pad thai", "pad-thai"],
  ["fried rice", "khao-pad"],
  ["chicken rice", "khao-man-gai"],
  ["can i have fried rice", "khao-pad"],
  ["one fried rice please", "khao-pad"],
  ["i want to eat noodles", "boat-noodles"],
  ["sticky rice", "sticky-rice"],
  ["thai tea", "thai-iced-tea"],
  ["congee", "joke"],
])("“%s” finds the dish %s first", (typed, slug) => {
  expect(slugs(typed)[0]).toBe(slug);
});

test("a question about what is there finds no dish, because a description does not name everything", () => {
  const typed = [
    "what is in pad thai",
    "does laab have pork",
    "is there peanut in phad thai",
    "pad krapow no egg",
    "water",
    "is there soy",
    "is there garlic",
    "are there eggs",
    "is there coconut",
    "noodles without shrimp",
    "pad thai no egg",
    "peanuts",
  ];
  expect(typed.flatMap(slugs)).toEqual([]);
  expect(phraseIds("is there wifi")).toEqual(["wifi-password"]);
});

test("a search for food without something, for an allergy or for a diet finds no dish", () => {
  const typed = [
    "no pork",
    "without egg",
    "dish without pork",
    "no peanuts",
    "cannot eat pork",
    "chicken no egg",
    "noodles no pork",
    "w/o pork",
    "avoid shrimp",
    "i dont like shrimp",
    "peanut free",
    "shrimp free",
    "egg free",
    "pork-free noodles",
    "eggless",
    "gluten",
    "allergic to shrimp",
    "egg allergy",
    "shrimp intolerance",
    "shrimp makes me sick",
    "vegetarian",
    "vegan",
    "meatless",
    "halal",
    "kosher",
    "not spicy",
    "non-spicy",
  ];
  expect(typed.filter((text) => slugs(text).length > 0)).toEqual([]);
});

test("no description of a dish promises a diet, so a search for one can find none", () => {
  const promise = /\b(?:vegan|vegetarian|halal|kosher|free|without|no)\b/i;
  expect(dishes.filter(({ description }) => promise.test(description))).toEqual([]);
});

test("every other spelling finds exactly the dishes it stands for", () => {
  const owners = Map.groupBy(
    Object.entries(extraDishWords).flatMap(([slug, words]) =>
      words.map((word) => ({ slug, word })),
    ),
    ({ word }) => word,
  );
  expect([...owners.keys()].map((word) => [word, slugs(word).toSorted()])).toEqual(
    [...owners].map(([word, dish]) => [word, dish.map(({ slug }) => slug).toSorted()]),
  );
  const shared = [...owners].flatMap(([word, { length }]) => (length > 1 ? [word] : []));
  expect(shared.toSorted()).toEqual([
    "guay teow",
    "kuai tiao",
    "kuay teow",
    "kuay tiew",
    "kway teow",
    "tom yam",
    "tomyam",
  ]);
  expect(Object.keys(extraDishWords).toSorted()).toEqual(dishes.map(({ slug }) => slug).toSorted());
  expect(slugs("one pad krapow please")).toEqual(["pad-kra-pao"]);
  expect(slugs("Som Tum")).toEqual(["som-tam"]);
});

test("every dish is the first dish for its own name", () => {
  expect(dishes.filter(({ name, slug }) => slugs(name)[0] !== slug)).toEqual([]);
});

test("a pharmacy is found by its other names, and a police station by police", () => {
  expect(["chemist", "drugstore"].map((text) => wordsFor(text)[0])).toEqual([
    "pharmacy",
    "pharmacy",
  ]);
  expect(wordsFor("police")).toContain("police station");
});

test("a number is left out for a dish, and never for a phrase", () => {
  expect(slugs("two fried rice")[0]).toBe("khao-pad");
  expect(phraseIds("three nights")).toEqual([]);
  expect(phraseIds("table for four")).not.toContain("table-for-two");
});

test("noodles find every dish with noodles", () => {
  const withNoodles = dishes.filter((dish) => /noodle/i.test(`${dish.name} ${dish.description}`));
  expect(slugs("noodles").toSorted()).toEqual(withNoodles.map(({ slug }) => slug).toSorted());
});

test("every phrase is the first result for its own meaning", () => {
  const later = phrases.filter(
    ({ meaning }) => find(meaning).phrases[0]?.phrase.meaning !== meaning,
  );
  expect(later.map(({ meaning }) => meaning)).toEqual([]);
});

test("every extra word finds its phrase", () => {
  expect(missed(extraWords, phraseIds)).toEqual([]);
});

test("a search about an allergy finds nothing, because no result is an answer to it", () => {
  const typed = [
    "allergy",
    "allergic",
    "allergies",
    "i am allergic to shrimp",
    "allergic to egg",
    "peanut allergy",
    "fish allergy",
    "medicine for allergy",
    "gluten free",
  ];
  expect(typed.filter((text) => !isEmpty(text))).toEqual([]);
  expect(Object.values(extraWords).flat().join(" ")).not.toMatch(/allerg|intoleran/);
});

test("what somebody does not want is found only where the app says no to it", () => {
  expect(phraseIds("no pork")).toEqual(["dont-eat-pork"]);
  expect(phraseIds("pork no")).toEqual(["dont-eat-pork"]);
  expect(phraseIds("without meat")).toEqual(["dont-eat-meat"]);
  const typed = ["no egg", "egg no", "egg i can't eat", "eggs i dont eat", "without shrimp"];
  expect(typed.filter((text) => !isEmpty(text))).toEqual([]);
});

test("what somebody wants is not found behind a no", () => {
  expect(phraseIds("i want pork")).not.toContain("dont-eat-pork");
  expect(phraseIds("with chili")).not.toContain("no-chili");
  expect(phraseIds("i need a bag")).not.toContain("no-bag");
  expect(phraseIds("i am married")).toEqual([]);
});

test("a question about what is in the food finds words, and no phrase that looks like an answer", () => {
  const typed = [
    "is there pork in this",
    "does this have egg",
    "does it contain shrimp",
    "is it safe to eat",
    "is this pork",
    "is there egg",
  ];
  expect(typed.flatMap((text) => [...phraseIds(text), ...slugs(text)])).toEqual([]);
  expect(find("does this have egg").words.map(({ word }) => word.meaning)).toContain("egg");
});

function missed(
  lists: Readonly<Record<string, readonly string[]>>,
  idsOf: (text: string) => readonly string[],
): readonly string[] {
  return Object.entries(lists).flatMap(([id, words]) =>
    words.filter((word) => !idsOf(word).includes(id)).map((word) => `${word}: ${id}`),
  );
}

function find(text: string) {
  const found = findWords({ sets, phrases, topics, dishes }, text);
  if (found === undefined) throw new Error(`"${text}" is too short to look for`);
  return found;
}

function phraseIds(text: string): readonly string[] {
  return find(text).phrases.map(({ phrase }) => phrase.id);
}

function wordsFor(text: string): readonly string[] {
  return find(text).words.map(({ word }) => word.meaning);
}

function slugs(text: string): readonly string[] {
  return find(text).dishes.map(({ slug }) => slug);
}

function isEmpty(text: string): boolean {
  return isNothing(find(text));
}
