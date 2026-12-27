import { createContentCatalog, type ContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import {
  afterThePass,
  alwaysFree,
  offeredAbilities,
  passLines,
  passPlan,
} from "../src/features/paywall/offer-words.ts";
import { countOffer, passKinds, type OfferCounts } from "../src/features/paywall/offer.ts";
import { frozenCatalog, frozenPack as pack } from "./frozen-pack.ts";
import { topicCatalog, topicLibrary } from "./topic-library.ts";

const committed = createContentCatalog("internal", committedLibrary);

const all: OfferCounts = {
  pass: { phrases: 328, wordSets: 20, buildUps: 5 },
  passAnswered: 310,
  passScenes: 70,
  passAbilities: [
    { topicId: "weather", text: "Talk about the rain" },
    { topicId: "health", text: "Say where it hurts" },
    { topicId: "plans", text: "Invite friends" },
    { topicId: "home", text: "Say what is broken" },
    { topicId: "getting-around", text: "Ask the way" },
  ],
  free: { phrases: 54, wordSets: 7, buildUps: 3 },
  dishes: 30,
  hasPrices: true,
  hasAnswers: true,
  hasSoundIntro: true,
  hasFirstConversation: true,
};

test("the frozen pack offers 34 phrases, all with replies, beside 15 free phrases", () => {
  expect(countOffer(frozenCatalog)).toEqual({
    pass: { phrases: 34, wordSets: 0, buildUps: 0 },
    passAnswered: 34,
    passScenes: 14,
    passAbilities: [],
    free: { phrases: 15, wordSets: 0, buildUps: 0 },
    dishes: pack.dishes.length,
    hasPrices: true,
    hasAnswers: true,
    hasSoundIntro: false,
    hasFirstConversation: false,
  });
});

test("the counts follow the content of the build", () => {
  const pass = topicLibrary.filter(({ topic }) => topic?.access === "pass");
  const answered = pass.flatMap(({ phrases }) =>
    phrases.filter((card) => card.replyVariants.length > 0),
  );
  expect(answered.length).toBeGreaterThan(0);
  const { pass: paid, passAnswered, free, dishes } = countOffer(topicCatalog);
  expect({ paid, passAnswered, free, dishes }).toEqual({
    paid: { phrases: 2, wordSets: 0, buildUps: 0 },
    passAnswered: answered.length,
    free: { phrases: 4, wordSets: 0, buildUps: 0 },
    dishes: 0,
  });
});

test("every kind of content that the Thailand Pass opens is counted and named under “You get”", () => {
  expect(kindsWithPass(committed)).toEqual(new Set(Object.keys(passKinds)));
  const { pass } = countOffer(committed);
  const lines = passLines(countOffer(committed))
    .map(({ text }) => text)
    .join(" ");
  for (const count of Object.values(pass)) {
    expect(count).toBeGreaterThan(0);
    expect(lines).toMatch(new RegExp(`\\b${count} more `));
  }
});

test("the offer says all of it, and names only what is there", () => {
  expect(passLines(all).map(({ text }) => text)).toEqual([
    "328 more phrases, in a male and a female voice. Both are AI voices for now.",
    "Replies you may hear back to 310 of them",
    "Some of these phrases come back for practice, as the free ones do.",
    "20 more sets of words, and 5 more sentences to build",
  ]);
  expect(alwaysFree(all)).toBe(
    "54 phrases with their replies, 7 sets of words, 3 sentences to build, 30 dishes, “Listen to prices”, “Listen to answers” with the free phrases, “How to read the sounds” and the first conversation.",
  );
  expect(afterThePass).toBe(
    "everything under “You get” locks. Nothing else changes, and you can extend before it ends or get a new one later.",
  );
  const few: OfferCounts = {
    ...all,
    pass: { phrases: 1, wordSets: 0, buildUps: 1 },
    free: { phrases: 1, wordSets: 1, buildUps: 0 },
    dishes: 0,
    hasPrices: false,
    hasAnswers: false,
    hasSoundIntro: false,
    hasFirstConversation: false,
  };
  expect(passLines(few).at(-1)?.text).toBe("1 more sentence to build");
  expect(passLines({ ...few, pass: { phrases: 1, wordSets: 0, buildUps: 0 } })).toHaveLength(3);
  expect(alwaysFree(few)).toBe("1 phrase with its replies and 1 set of words.");
});

test("the offer leads with three things to say, and with the Topic that led there", () => {
  const texts = (lead?: string) => offeredAbilities(all, lead).map(({ text }) => text);
  const usual = ["Ask the way", "Say what is broken", "Invite friends"];
  expect(texts()).toEqual(usual);
  expect(texts("weather")).toEqual(["Talk about the rain", ...usual.slice(0, 2)]);
  expect(texts("plans")).toEqual(["Invite friends", "Ask the way", "Say what is broken"]);
  expect(texts("a Topic without a text")).toEqual(usual);
  expect(offeredAbilities({ ...all, passAbilities: [] }, "plans")).toEqual([]);
});

test("the offer says how long the scenes take, unless one a day does not fit into the Pass", () => {
  expect(passPlan(all)).toBe(
    "There are 70 short scenes from everyday life. With one a day, you finish in 70 days.",
  );
  expect(passPlan({ ...all, passScenes: 90 })).toContain("in 90 days");
  expect(passPlan({ ...all, passScenes: 91 })).toBeUndefined();
  expect(passPlan({ ...all, passScenes: 0 })).toBeUndefined();
});

test("every Topic of the Pass says what a Learner can say after it, so that the offer can name it", () => {
  const { passAbilities, passScenes } = countOffer(committed);
  const topics = committed.topics.filter(({ access }) => access === "pass");
  expect(passAbilities.map(({ topicId }) => topicId)).toEqual(topics.map(({ id }) => id));
  for (const { text } of passAbilities) expect(text).toMatch(/^[A-Z][^.]+[^.,]$/);
  expect(offeredAbilities(countOffer(committed), undefined)).toHaveLength(3);
  expect(passPlan(countOffer(committed))).toContain(`${passScenes} short scenes`);
});

/** The kinds of content in the catalog that have something with the label "pass", by the name of their list. */
function kindsWithPass(catalog: ContentCatalog): ReadonlySet<string> {
  const kinds = new Set<string>();
  const visit = (value: unknown, list: string) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, list);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    if (Reflect.get(value, "access") === "pass") kinds.add(list);
    for (const [name, part] of Object.entries(value)) visit(part, name);
  };
  visit(catalog, "");
  for (const holdsOthers of ["topics", "phrase"]) kinds.delete(holdsOthers);
  return kinds;
}
