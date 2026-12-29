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

export const landingTitle = "Learn the Thai you need to live in Thailand";

export const startOnFirstScreen = (page: Page) =>
  page.getByRole("region", { name: landingTitle }).getByRole("button", { name: "Start free" });

/** Presses Start on the landing page, chooses the polite word on the next page, and goes on to the conversation. */
export async function startWith(page: Page, who: "Men" | "Women"): Promise<void> {
  await startOnFirstScreen(page).click();
  await choosePoliteWord(page, who);
}

/** Chooses the polite word on its page, which Start leads to, and goes on to the conversation. */
export async function choosePoliteWord(page: Page, who: "Men" | "Women"): Promise<void> {
  await page.getByRole("radio", { name: new RegExp(`^${who} usually say`) }).click();
  await page.getByRole("button", { name: "Go on" }).click();
}

/** Does the same and skips the first conversation, which leads to Home. */
export async function startAndSkip(page: Page, who: "Men" | "Women"): Promise<void> {
  await startWith(page, who);
  await page.getByRole("button", { name: "Skip" }).click();
}
