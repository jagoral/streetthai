import { inSentence } from "../src/features/daily-talk/talk-text.ts";
import type { Speaker, Told, ToldSentence } from "@streetthai/talk";
import { expect, test } from "vitest";
import {
  labelsOfPair,
  quotedBefore,
  storyWords,
  withAsked,
} from "../src/features/talk-page/turn-words.ts";

const ploy: Speaker = { id: "ploy", name: "Ploy", pronoun: "her", from: "from work" };
const landlady: Speaker = { id: "landlady", name: "Your landlady", pronoun: "her" };
const golf: Speaker = { id: "golf", name: "Golf", pronoun: "him" };
const sentence = (text: string, isNote = false): ToldSentence => ({
  is: "sentence",
  text,
  isNote,
});

test("the words of the story stand behind the situation, and the page has some for when nobody is there", () => {
  expect(withAsked("He waits.", "Ask him:", "Say:")).toBe("He waits. Ask him:");
  expect(withAsked("", "Tell Ploy:", "Say:")).toBe("Tell Ploy:");
  expect(withAsked("You see your door.", undefined, "Say:")).toBe("You see your door. Say:");
});

test("a voice inside a sentence sounds before the card, and one after it does not", () => {
  const clip = { line: "really", voice: "male" } as const;
  const quote: Told = { ...sentence("“Really?” asks Beam."), clip };
  const voice: Told = { is: "voice", who: ploy, clip, showsMeaning: true, isAgain: false };
  expect(quotedBefore([sentence("One."), quote, voice])).toEqual([clip]);
  expect(quotedBefore([voice, quote])).toEqual([]);
  expect(quotedBefore([quote])).toEqual([]);
});

test("the script says which sentence is the large one", () => {
  const large: Told = { ...sentence("Three."), isLarge: true };
  expect(storyWords([sentence("One."), sentence("Two."), large, sentence("Four.")])).toMatchObject({
    over: "One. Two.",
    large: "Three.",
    after: ["Four."],
  });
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
