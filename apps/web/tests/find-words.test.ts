import { expect, test } from "vitest";
import { countFound, findWords } from "../src/features/words/find-words.ts";
import { wordSections } from "../src/features/words/word-sections.ts";
import { manySetsCatalog, wholeSets as sets, wordSetCatalog } from "./word-set-library.ts";

const { phrases, topics } = wordSetCatalog;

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
  const found =
    fruits && findWords({ sets: [{ ...fruits, words }], phrases: [], topics, dishes: [] }, "co");
  expect(found?.words.map(({ word }) => word.meaning)).toEqual([
    "coconut",
    "black coffee",
    "person (for counting)",
  ]);
});

test("a set with the text in its name goes first when no word has the text itself", () => {
  expect(["colour", "color", "colors", "fruits"].map(isSetFirst)).toEqual([true, true, true, true]);
  expect(["co", "mango"].map(isSetFirst)).toEqual([false, false]);
  const [fruits] = sets.filter(({ id }) => id === "fruits");
  if (fruits === undefined) throw new Error("the library has no fruits");
  const words = [{ id: "cool", meaning: "air conditioner" }];
  const named = (title: string, text: string) =>
    findWords({ sets: [{ ...fruits, title, words }], phrases: [], topics, dishes: [] }, text)
      ?.setsFirst;
  expect(named("Everyday actions", "ac")).toBe(false);
  expect(["country", "countries"].map((text) => named("Countries", text))).toEqual([true, true]);
});

test("the count leaves out a part without a result", () => {
  expect(["coc", "co", "blue", "fruit", "zz"].map(count)).toEqual([
    "1 word",
    "2 words, 1 set, 1 topic",
    "2 words",
    "1 word, 1 set, 1 topic",
    "",
  ]);
});

test("it finds phrases too, each with its Topic, the ones that begin with the letters first", () => {
  const [first, second] = phrases;
  const [topic] = topics.filter(({ id }) => id === first?.topicId);
  if (first === undefined || second === undefined) throw new Error("the library has no phrases");
  const some = [
    { ...first, id: "booking", meaning: "I have a booking." },
    { ...first, id: "book", meaning: "Book a table, please" },
    { ...first, id: "shake", meaning: "One watermelon shake, please." },
    { ...first, id: "gone", meaning: "Booked out", topicId: "a Topic that is not here" },
  ];
  const look = (text: string) => findWords({ sets: [], phrases: some, topics, dishes: [] }, text);
  expect(look("book")?.phrases.map(({ phrase }) => phrase.id)).toEqual(["book", "booking"]);
  expect(look("booking")?.phrases).toEqual([{ phrase: some[0], topic }]);
  expect(look("shake")?.phrases.map(({ phrase }) => phrase.id)).toEqual(["shake"]);
  const water = ["Watermelon", "plain water", "Water"].map((meaning) => ({ ...first, meaning }));
  expect(
    findWords({ sets: [], phrases: water, topics, dishes: [] }, "water")?.phrases.map(
      (one) => one.phrase.meaning,
    ),
  ).toEqual(["Water", "plain water", "Watermelon"]);
  expect(look("b")).toBeUndefined();
  expect(["shake", "book"].map((text) => countFound(look(text) ?? nothing))).toEqual([
    "1 phrase",
    "2 phrases",
  ]);
});

test("another English word for the same thing finds it too, after what has the word itself", () => {
  const [first] = phrases;
  if (first === undefined) throw new Error("the library has no phrases");
  const look = (text: string, meanings: readonly string[]) =>
    findWords(
      { sets: [], phrases: meanings.map((meaning) => ({ ...first, meaning })), topics, dishes: [] },
      text,
    )?.phrases.map(({ phrase }) => phrase.meaning);
  const rooms = ["Where is the restroom?", "The toilet is blocked."];
  expect(look("toilet", rooms)).toEqual(rooms.toReversed());
  const paid = { ...first, meaning: "The toilet is blocked.", access: "pass" as const };
  const free = { ...first, meaning: "Where is the restroom?", access: "free" as const };
  const found = findWords({ sets: [], phrases: [paid, free], topics, dishes: [] }, "toilet");
  expect(found?.phrases.map(({ phrase }) => phrase)).toEqual([free, paid]);
  const business = { ...first, meaning: "business owner", access: "free" as const };
  const bus = { ...first, meaning: "bus", access: "pass" as const };
  const exact = findWords({ sets: [], phrases: [business, bus], topics, dishes: [] }, "bus");
  expect(exact?.phrases.map(({ phrase }) => phrase)).toEqual([bus, business]);
  expect(look("bathr", rooms)).toEqual(["Where is the restroom?"]);
  expect(look("bat", rooms)).toEqual([]);
  expect(look("toilets", rooms)).toHaveLength(2);
  expect(look("bookings", ["I have a booking."])).toHaveLength(1);
  expect(look("his", ["Hello!"])).toEqual([]);
  expect(look("press", ["This is a present."])).toEqual([]);
  expect(look("does", ["Do you have a menu?"])).toEqual([]);
  expect(look("classes", ["A cooking class, please."])).toHaveLength(1);
  expect(look("mangos", ["A mangosteen", "I like mango", "Two mangoes"])).toEqual([
    "I like mango",
    "Two mangoes",
    "A mangosteen",
  ]);
  expect(look("good", ["See you tomorrow."])).toEqual([]);
  expect(look("goodbye", ["See you tomorrow."])).toHaveLength(1);
  expect(look("i'l", ["I'll take two."])).toHaveLength(1);
  expect(look("wifi", ["What is the Wi-Fi password?"])).toHaveLength(1);
  expect(look("ill", ["I'll take it to go, please.", "I don't feel well."])).toEqual([
    "I don't feel well.",
  ]);
  expect(look("i'll", ["I'll take it to go, please.", "I don't feel well."])).toHaveLength(1);
  expect(look("im", ["I'm lost."])).toHaveLength(1);
});

test("from 20 sets the names of the groups stand over them, the same for everybody, and none is lost", () => {
  const { wordSets: many } = manySetsCatalog;
  expect(many).toHaveLength(20);
  const [free, paid] = [undefined, { hasPaidAccess: true, passEndedAt: null }].map((access) =>
    wordSections(many, access),
  );
  expect(free).toEqual(paid);
  expect(free?.map((section) => [section.heading, section.sets.length])).toEqual([
    ["Numbers and counting", 1],
    ["Time", 1],
    ["Food and drink", 1],
    ["Describing things", 1],
    ["More words", 16],
  ]);
  expect(free?.flatMap((section) => section.sets)).toHaveLength(20);
  expect(wordSections(many.slice(1), undefined).map(({ heading }) => heading)).toEqual([
    "Free",
    "With the Thailand Pass",
  ]);
});

function find(text: string) {
  const found = findWords({ sets, phrases: [], topics, dishes: [] }, text);
  return (
    found && {
      words: found.words.map(({ word }) => word.meaning),
      sets: found.sets.map(({ title }) => title),
    }
  );
}

function isSetFirst(text: string) {
  return findWords({ sets, phrases: [], topics, dishes: [] }, text)?.setsFirst;
}

const nothing = {
  topics: [],
  words: [],
  sets: [],
  phrases: [],
  dishes: [],
  leadsToFood: false,
  leadsToSounds: false,
  leadsToPrices: false,
  taste: undefined,
};

function count(text: string): string {
  return countFound(findWords({ sets, phrases: [], topics, dishes: [] }, text) ?? nothing);
}

test("a search for prices or numbers leads to Listen to prices, and one for a phrase about them does not", () => {
  expect(
    ["prices", "Price", "numbers", "the money"].filter((text) => !leadsToPrices(text)),
  ).toEqual([]);
  expect(
    ["price of shrimp", "phone number", "hello"].filter((text) => leadsToPrices(text)),
  ).toEqual([]);
  expect(leadsToPrices("prices", false)).toBe(false);
});

function leadsToPrices(text: string, hasPrices = true): boolean {
  const found = findWords({ sets, phrases: [], topics, dishes: [], hasPrices }, text);
  return found?.leadsToPrices ?? false;
}
