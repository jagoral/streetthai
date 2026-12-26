import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { warningOf } from "../src/features/phrases/phrase-warnings.ts";
import { wordsOfPhrase } from "../src/features/words/phrase-words.ts";

test("no phrase with a note has another row beside its title", async () => {
  const content = createContentCatalog("internal", committedLibrary);
  const cards = await Promise.all(content.phrases.map(({ id }) => content.getPhrase(id)));
  const noted = cards.flatMap((card) => (card?.goodToKnow === undefined ? [] : [card.id]));
  expect(noted).toContain("whats-your-name");
  const crowded = noted.filter(
    (id) =>
      content.fullerVersion(id) !== undefined ||
      wordsOfPhrase(content, id) !== undefined ||
      warningOf({ id }) !== undefined,
  );
  expect(crowded).toEqual([]);
});
