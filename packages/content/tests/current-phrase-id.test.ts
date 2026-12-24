import { expect, test } from "vitest";
import { createContentCatalog, currentPhraseId, retiredPhrases } from "../index.ts";

const retired = new Map([
  ["pay-with-card", "pay-by-card"],
  ["card-please", "pay-with-card"],
  ["loop-a", "loop-b"],
  ["loop-b", "loop-a"],
]);

test("a retired phrase leads to the one that replaced it, also after two replacements", () => {
  expect(currentPhraseId("pay-with-card", retired)).toBe("pay-by-card");
  expect(currentPhraseId("card-please", retired)).toBe("pay-by-card");
});

test("a phrase that was never retired, or that nobody knows, keeps its id", () => {
  for (const id of ["pay-by-card", "constructor", ""]) {
    expect(currentPhraseId(id, retired)).toBe(id);
    expect(currentPhraseId(id)).toBe(id);
  }
});

test("a mistake that sends two phrases to each other still ends", () => {
  expect(["loop-a", "loop-b"]).toContain(currentPhraseId("loop-a", retired));
});

test("every retired phrase is out of the packs, and its replacement is in one", async () => {
  const phrases = await createContentCatalog("internal").listPhrases();
  const published = new Set(phrases.map(({ id }) => id));
  for (const id of retiredPhrases.keys()) {
    expect(published.has(id), `${id} is retired and still in a pack`).toBe(false);
    expect(published.has(currentPhraseId(id)), `${id} leads to no phrase`).toBe(true);
  }
});

test("every phrase id fits the 128 characters that the Memory Bank stores", async () => {
  const phrases = await createContentCatalog("internal").listPhrases();
  expect(phrases.filter(({ id }) => id.length > 128)).toEqual([]);
});
