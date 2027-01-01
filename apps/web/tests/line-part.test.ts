import { lineWords } from "@streetthai/content";
import { expect, test } from "vitest";
import { differingWords, lineOfWords } from "../src/features/daily-talk/line-part.ts";
import { talkLine } from "./talk-lines.ts";

const spelled = (words: ReturnType<typeof lineWords>) =>
  words.map(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling).join("-"));

const [shrimp, chicken, like, hello] = [
  talkLine("order-khao-pad-shrimp").spoken,
  talkLine("order-khao-pad-chicken").spoken,
  talkLine("like-it-a-lot").spoken,
  talkLine("hello").spoken,
];

test("two orders differ in the dish only, and the pair shows no more", () => {
  expect(spelled(differingWords(shrimp, chicken))).toEqual(["gûng"]);
  expect(spelled(differingWords(chicken, shrimp))).toEqual(["gài"]);
});

test("two lines that share nothing differ in every word but the polite one", () => {
  expect(spelled(differingWords(like, hello))).toEqual(["chɔ̂ɔp", "mâak"]);
  expect(spelled(differingWords(like, like))).toEqual(["chɔ̂ɔp", "mâak"]);
});

test("a word alone is a line with its own meaning, and has no sound of the whole", () => {
  const [, very] = lineWords(like);
  if (very === undefined) throw new Error("the line has no second word");
  const word = lineOfWords(like, [very]);
  expect(spelled(lineWords(word))).toEqual(["mâak"]);
  expect(word.wordMeanings).toEqual(["very much"]);
  expect([word.clip, word.particle]).toEqual([undefined, undefined]);
});
