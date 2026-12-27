import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { findWords } from "../src/features/words/find-words.ts";

const { phrases, topics, loadLists } = createContentCatalog("internal", committedLibrary);
const { wordSets: sets, dishes } = await loadLists();

test.each([
  "following me",
  "Someone is following me",
  "someone's following me",
  "being followed",
  "I'm being followed",
  "stranger",
  "strangers",
  "leave me alone",
  "Please leave me alone!",
  "harassing",
  "he is harassing me",
  "harassment",
  "stalker",
])("“%s” finds the free call for help first, and then “I don't know this person.”", (typed) => {
  const found = findWords({ sets, phrases, topics, dishes }, typed);
  const lines = found?.phrases.map(({ phrase }) => [phrase.id, phrase.access]);
  expect(lines).toEqual([
    ["help-me", "free"],
    ["dont-know-this-person", "pass"],
  ]);
  expect([found?.words, found?.sets, found?.topics, found?.dishes]).toEqual([[], [], [], []]);
});
