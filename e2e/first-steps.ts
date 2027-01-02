import type { Page } from "@playwright/test";
import { tap } from "./talk-by-hand.ts";

export const landingTitle = "Learn the Thai you need to live in Thailand";
export const soupsTitle = "Which soup would you eat?";

export const startOnFirstScreen = (page: Page) =>
  page.getByRole("region", { name: landingTitle }).getByRole("button", { name: /^Start free/ });

/** Presses Start on the landing page, and goes on in the first visit until the polite word is chosen. */
export async function startWith(page: Page, politeWord: "kâ" | "kráp"): Promise<void> {
  await startOnFirstScreen(page).click();
  await goToPloy(page);
  await choosePoliteWord(page, politeWord);
}

/** Chooses the polite word on the page before the talk with Ploy. */
export async function choosePoliteWord(page: Page, politeWord: "kâ" | "kráp"): Promise<void> {
  await tap(page.getByRole("button", { name: "Get the first one" }));
  await tap(page.getByRole("button", { name: new RegExp(`^${politeWord}`) }));
}

/** Goes from the two soups to the page before the talk with Ploy. */
export async function goToPloy(page: Page): Promise<void> {
  for (const name of [
    "Spicy soup",
    "Listen to them",
    "Not spicy",
    /^Spicy$/,
    "Hear what she asks you",
    /^pèt/,
    "Meet somebody to talk to",
  ]) {
    await tap(page.getByRole("button", { name }));
  }
}
