import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { nameInList, warningOf } from "../src/features/phrases/phrase-warnings.ts";

test("only the call for help has a warning, which is how its tip in the library begins", async () => {
  const { loadTopic } = createContentCatalog("internal", committedLibrary);
  const topic = await loadTopic("first-days");
  const card = topic?.phrases.find(({ id }) => id === "help-me");
  expect(warningOf({ id: "how-much" })).toBeUndefined();
  expect(card?.tip).toMatch(new RegExp(`^${warningOf({ id: "help-me" })}\\b`));
});

test("in a list a screen reader hears the warning after the meaning and the tick", () => {
  const help = { id: "help-me", meaning: "Please help me!" };
  expect(nameInList(help, false)).toBe("Please help me! Only for real danger.");
  expect(nameInList(help, true)).toBe("Please help me! Done before. Only for real danger.");
  expect(nameInList({ id: "how-much", meaning: "How much is this?" }, false)).toBe(
    "How much is this?",
  );
});
