import { createContentCatalog, libraryFrom, parseStudioPack } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { mountApp, useAppPage } from "./app-harness.tsx";

import { topicLibrary } from "./topic-library.ts";
import { manySetsCatalog } from "./word-set-library.ts";

/** The small library, whose phrase "I'll take it to go, please" has the id of the call for help. */
const packs: unknown = JSON.parse(
  JSON.stringify(topicLibrary).replaceAll('"takeaway"', '"help-me"'),
);
const content = createContentCatalog(
  "internal",
  libraryFrom((Array.isArray(packs) ? packs : []).map(parseStudioPack)),
);
const warning = "Only for real danger";

useAppPage("phrase-warning-lists-test", [360, 640]);

test("Saved says it on a phone", async () => {
  await mountApp("/saved", { content, saved: ["help-me", "how-much"] });
  await expect.element(page.getByText(warning, { exact: true })).toBeVisible();
});

test("a found phrase says it beside its Topic", async () => {
  const { phrases, topics } = content;
  await mountApp("/phrases/words", { content: { ...manySetsCatalog, phrases, topics } });
  await page.getByRole("searchbox").fill("to go");
  await expect.element(page.getByText(`The Topic greetings. ${warning}`)).toBeVisible();
});
