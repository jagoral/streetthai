import type { Speaker, Told } from "@streetthai/talk";
import { expect, test } from "vitest";
import {
  askedOf,
  inSentence,
  labelsOfPair,
  listenFirst,
  storyWords,
  withAsked,
} from "../src/features/talk-page/turn-words.ts";

const ploy: Speaker = { id: "ploy", name: "Ploy", pronoun: "her", from: "from work" };
const landlady: Speaker = { id: "landlady", name: "Your landlady", pronoun: "her" };
const golf: Speaker = { id: "golf", name: "Golf", pronoun: "him" };
const sentence = (text: string, isNote = false): Told => ({ is: "sentence", text, isNote });

test("somebody is told or asked, by their name only where nothing else says who it is", () => {
  const tell = { meaning: "I like it a lot.", isShown: true };
  expect(askedOf({ ...tell, to: ploy, isAlone: false })).toBe("Tell her:");
  expect(askedOf({ ...tell, to: landlady, isAlone: true })).toBe("Tell your landlady:");
  expect(askedOf({ ...tell, isAlone: true })).toBe("Say:");
  const ask = { meaning: "And you?", isShown: false, isAlone: false };
  expect(askedOf({ ...ask, to: golf })).toBe("What do you ask him?");
  expect(askedOf({ ...ask, isAlone: true })).toBe("What do you say?");
  expect(listenFirst({ meaning: "And you?", to: ploy, isAlone: true })).toBe(
    "Listen first, then ask Ploy:",
  );
});

test("the words of a script win where they fit: a colon before the line, a question in its place", () => {
  const asks = "Ask her back:";
  expect(askedOf({ meaning: "And you?", asks, to: ploy, isShown: true, isAlone: false })).toBe(
    asks,
  );
  expect(askedOf({ meaning: "And you?", asks, to: ploy, isShown: false, isAlone: false })).toBe(
    "What do you ask her?",
  );
});

test("a script that ends on “Ask her.” says it once", () => {
  expect(withAsked("You want to know more. Ask her.", "Ask her:")).toBe(
    "You want to know more. Ask her:",
  );
  expect(withAsked("", "Tell Ploy:")).toBe("Tell Ploy:");
});

test("of three sentences the first one is small, and a fact about Thailand stands apart", () => {
  expect(storyWords([sentence("One."), sentence("Two.")])).toMatchObject({
    over: undefined,
    large: "One.",
    after: ["Two."],
  });
  expect(
    storyWords([sentence("One."), sentence("Two."), sentence("Three."), sentence("A fact.", true)]),
  ).toEqual({ over: "One.", large: "Two.", after: ["Three."], notes: ["A fact."] });
  expect(storyWords([sentence("A fact.", true)])).toMatchObject({ large: "A fact.", notes: [] });
  expect(storyWords([])).toMatchObject({ large: undefined, after: [], notes: [] });
});

test("a plate was brought, and everything else was only said", () => {
  expect(labelsOfPair(ploy, true)).toEqual({ theirs: "She brought", own: "You ordered" });
  expect(labelsOfPair(golf, false)).toEqual({ theirs: "He said", own: "You meant" });
  expect([landlady.name, "The cook", "Ploy", "Anan"].map(inSentence)).toEqual([
    "your landlady",
    "the cook",
    "Ploy",
    "Anan",
  ]);
});
