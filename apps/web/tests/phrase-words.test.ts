import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { phraseBehind, wordsOfPhrase } from "../src/features/words/phrase-words.ts";

test.each([
  ["how-much", "To understand the price", "Numbers"],
  ["from-uk", "Not from the UK?", "Countries"],
  ["im-a-teacher", "Not a teacher?", "Jobs"],
])("%s leads to words that a Learner without a Pass may open, and back", (id, label, title) => {
  const content = createContentCatalog("internal", committedLibrary);
  const way = wordsOfPhrase(content, id);
  expect(way).toMatchObject({ label, set: { title, access: "free" } });
  expect(phraseBehind(content, way?.set.id ?? "", "phrase")?.id).toBe(id);
});
