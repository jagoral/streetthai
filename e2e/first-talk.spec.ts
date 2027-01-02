import type { Locator, Page } from "@playwright/test";
import { collectConsoleProblems } from "./console-problems.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, isNew: true });

test("somebody new holds their first talk in Thai, without a signal from Ploy's desk on", async ({
  page,
  context,
}) => {
  const problems = collectConsoleProblems(page);
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  const isAt = (step: string) =>
    expect(page.locator(`[data-slot="first-visit"][data-step="${step}"]`)).toBeVisible();
  await page.clock.install();
  await page.goto("/new/start");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which soup would you eat?");
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await tap(button("Spicy soup"));
  await tap(button("Listen to them"));
  await tap(button("Not spicy"));
  await tap(page.getByRole("button", { name: "Spicy", exact: true }));
  await tap(button("Hear what she asks you"));
  await tap(button(/^pèt/));
  await tap(button("Meet somebody to talk to"));
  await isAt("before-talk");

  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);

  await tap(button("Get the first one"));
  await tap(button(/^kâ/));
  await say(page);
  await tap(button("Go on"));
  await tap(button(/^yang/));
  await say(page);
  await tap(button("Go on"));
  await tap(button(/It goes up/));
  await say(page);
  await tap(button("Go on"));
  await isAt("hello");
  await say(page);
  await isAt("answer-her");
  await say(page);
  await tap(button("Yes"));
  await tap(button("Show them in writing"));
  const thanks = page.getByRole("group").filter({ hasText: "kɔ̀ɔp" });
  await tap(thanks.getByRole("button", { name: "This one" }));
  await say(page);
  await tap(button("Eat your banana and go home"));
  await say(page);
  await isAt("whole-answer");
  await say(page);
  await tap(button("Your banana"));
  await say(page);
  await tap(button("Go inside"));

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Done for now.");
  await expect(page.getByText("You said these today:")).toBeVisible();
  await expect(page.getByText("Saved in this browser.")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/new");
  await page.getByRole("link", { name: "Your banana. Now in My days." }).click();
  await expect(page.getByText("Thank you.").first()).toBeVisible();
  expect(problems).toEqual([]);
});

/** Taps once somebody can have seen the screen, because an earlier tap counts for nobody. */
async function tap(button: Locator): Promise<void> {
  await expect(button).toBeVisible();
  await button.page().clock.fastForward(timeToSee);
  await button.click();
}

/** Holds the button as long as the longest line takes. */
async function say(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Speak" }).hover();
  await page.clock.fastForward(timeToSee);
  await page.mouse.down();
  await page.clock.fastForward(4000);
  await page.mouse.up();
}

const timeToSee = 400;
