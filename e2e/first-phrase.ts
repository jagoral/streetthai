import type { Page } from "@playwright/test";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";

/** The title of the phrase on the landing page: the first of Greetings, or of the first free Topic without it. */
export function firstPhraseTitle(): string {
  const { topics } = createContentCatalog("internal", committedLibrary);
  const free = topics.filter(({ access }) => access === "free");
  const topic = free.find(({ id }) => id === "greetings") ?? free[0];
  const first = topic?.scenes[0]?.phrases[0];
  if (first === undefined) throw new Error("the library has no free phrase");
  return first.meaning.replace(/\.$/, "");
}

/** Presses Start on the landing page and skips the first conversation, which leads to Home. */
export async function startAndSkip(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
}
