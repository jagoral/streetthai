import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { loadSampleCard } from "../src/features/phrases/phrase-cards.ts";
import { frozenCatalog } from "./frozen-pack.ts";

test("Settings shows both polite words with a phrase that everybody meets early", async () => {
  const sample = await loadSampleCard(createContentCatalog("user-testing", committedLibrary));
  expect(sample?.id).toBe("thank-you");
});

test("a build without that phrase shows its first one", async () => {
  const sample = await loadSampleCard(frozenCatalog);
  expect(sample?.id).toBe(frozenCatalog.phrases[0]?.id);
});
