import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import {
  createConversationStore,
  type ConversationStore,
} from "../src/features/conversation/conversation-store.ts";
import { noChoices, places, type Place } from "../src/features/conversation/conversation-places.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { knownBefore } from "../src/features/first-visit/known-before.ts";
import { taughtLines, type KnownBefore } from "../src/features/first-visit/visit-run.ts";
import { createLearnerLines } from "../src/features/lines/learner-lines.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { mapStorage } from "./map-storage.ts";
import { oldPhoneOf, type OldAppPerson } from "./old-app-copies.ts";

const wholeLibrary = createContentCatalog("internal", committedLibrary);
const clock = { now: () => new Date("2027-01-02T19:00:00") };

/** The phone of somebody, which refuses every change. */
function knownOn(local: Map<string, string>): KnownBefore {
  const refuse = () => {
    throw new Error("Nothing that is stored may change.");
  };
  const openStorage = () => ({ ...mapStorage(local), setItem: refuse, removeItem: refuse });
  const metDays = createMetDaysStore(openStorage, clock);
  const { taught } = createLearnerLines({
    openStorage,
    metDays,
    places: createPlaceStore(openStorage, metDays),
    content: wholeLibrary,
  }).read();
  return knownBefore({
    taught,
    memory: createLineMemory(openStorage, metDays).read(),
    conversation: createConversationStore(openStorage),
  });
}

const knownLines = ({ knows }: KnownBefore) => taughtLines.filter(knows);

/** Somebody who talked with Bee as `talk` says, in the app from before. */
function afterBee(talk: (store: ConversationStore) => void): KnownBefore {
  const local = new Map<string, string>();
  talk(createConversationStore(() => mapStorage(local)));
  return knownOn(local);
}

const people: Readonly<Record<OldAppPerson, readonly string[]>> = {
  somebodyNew: [],
  onlyStarted: [],
  leftBeeHalfway: ["hello"],
  learned: ["hello", "im-good#2", "and-you", "thank-you"],
  account: ["hello", "im-good#2", "and-you", "thank-you"],
  secondDevice: ["hello", "im-good#2", "and-you", "thank-you"],
  pass: ["hello", "im-good#2", "and-you", "thank-you", "is-this-one-spicy"],
  freeDays: ["hello", "im-good#2", "and-you", "thank-you", "is-this-one-spicy"],
};

test.each(Object.entries(people))("on the phone of %s the same lines are known", (name, lines) => {
  const person = Object.keys(people).find((one): one is OldAppPerson => one === name);
  if (person === undefined) throw new Error(`Nobody is called ${name}.`);
  const known = knownOn(oldPhoneOf(person));
  expect(knownLines(known)).toEqual(lines);
  expect(known.hasLearned).toBe(lines.length > 0);
});

test("wherever somebody left Bee after the first line, the hello is known", () => {
  const first: Place = { part: "learn", key: "hello" };
  expect(afterBee((store) => store.keepPlace(first)).hasLearned).toBe(false);
  for (const place of places.slice(1)) {
    const known = afterBee((store) => store.keepPlace(place));
    expect(knownLines(known)).toEqual(["hello"]);
    expect(known.hasLearned).toBe(true);
  }
});

test("who said all lines to Bee and then skipped the talk keeps them", () => {
  const known = afterBee((store) => {
    store.keepPlace({ part: "lines" });
    store.forgetPlace();
  });
  expect(knownLines(known)).toEqual(["hello"]);
});

test("a name or a country alone is no line", () => {
  const known = afterBee((store) => store.keep({ ...noChoices, name: "Alex", country: "from-uk" }));
  expect(known.hasLearned).toBe(false);
});
