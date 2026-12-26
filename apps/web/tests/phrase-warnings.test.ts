import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { warningOf } from "../src/features/phrases/phrase-warnings.ts";

test("only the call for help has a warning, which is how its tip in the library begins", async () => {
  const { loadTopic } = createContentCatalog("internal", committedLibrary);
  const topic = await loadTopic("first-days");
  const card = topic?.phrases.find(({ id }) => id === "help-me");
  expect(warningOf({ id: "how-much" })).toBeUndefined();
  expect(card?.tip).toMatch(new RegExp(`^${warningOf({ id: "help-me" })}\\b`));
});
