import type { Page } from "@playwright/test";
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
  await button("Spicy soup").click();
  await button("Listen to them").click();
  await button("Not spicy").click();
  await page.getByRole("button", { name: "Spicy", exact: true }).click();
  await button("Hear what she asks you").click();
  await button(/^pèt/).click();
  await button("Meet somebody to talk to").click();
  await isAt("before-talk");

  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);

  await button("Get the first one").click();
  await button(/^kâ/).click();
  await say(page);
  await button("Go on").click();
  await button(/^yang/).click();
  await say(page);
  await button("Go on").click();
  await button(/It goes up/).click();
  await say(page);
  await button("Go on").click();
  await isAt("hello");
  await say(page);
  await isAt("answer-her");
  await say(page);
  await button("Yes").click();
  await button("Show them in writing").click();
  await page
    .getByRole("group")
    .filter({ hasText: "kɔ̀ɔp" })
    .getByRole("button", { name: "This one" })
    .click();
  await say(page);
  await button("Eat your banana and go home").click();
  await say(page);
  await isAt("whole-answer");
  await say(page);
  await button("Your banana").click();
  await say(page);
  await button("Go inside").click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Done for now.");
  await expect(page.getByText("You said these today:")).toBeVisible();
  await expect(page.getByText("Saved in this browser.")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/new");
  await page.getByRole("link", { name: "Your banana. Now in My days." }).click();
  await expect(page.getByText("Thank you.").first()).toBeVisible();
  expect(problems).toEqual([]);
});

/** Holds the button as long as the longest line takes. */
async function say(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Speak" }).hover();
  await page.mouse.down();
  await page.clock.fastForward(4000);
  await page.mouse.up();
}
