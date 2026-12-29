import {
  choosePoliteWord,
  firstPhraseTitle,
  landingTitle,
  startOnFirstScreen,
} from "./first-phrase.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, isNew: true });

test("a stranger chooses their polite word, says a line to their neighbour, and finds Home with it, also offline", async ({
  page,
  context,
}) => {
  const path = new URL("../src/content/fixtures/fixture-clip.mp3", import.meta.url).pathname;
  await context.route("https://audio.streetthai.app/**", (route) =>
    route.fulfill({ contentType: "audio/mpeg", path }),
  );
  const clip = context.waitForEvent("request", {
    predicate: (request) =>
      request.serviceWorker() === null && request.url().startsWith("https://audio.streetthai.app/"),
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(landingTitle);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);

  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  await page.goBack();
  await startOnFirstScreen(page).press("Enter");
  await choosePoliteWord(page, "Women");
  await clip;
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Hello!");
  await expect(page.getByRole("button", { name: "Next line", exact: true })).toBeFocused();
  const player = page.locator('[data-slot="conversation-player"]');
  await expect(player).toHaveAttribute("data-guarded", "false");
  await page.getByRole("button", { name: "Next line", exact: true }).click();
  await expect(title).toHaveText("My name’s Sam.");
  await expect(player).toHaveAttribute("data-guarded", "false");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(title).toHaveText("My name’s …");
  await page.goBack();
  await expect(title).toHaveText("Hello!");
  await page.goBack();
  await expect(title).toHaveText(`Choose your polite “${firstPhraseTitle()}”`);
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(title).toHaveText("Hello!");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeFocused();
  expect(new URL(page.url()).pathname).toBe("/");

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("StreetThai");
  await page.getByRole("link", { name: /^Start: / }).click();
  await expect(page.locator('[data-slot="tone-syllables"]').first()).toContainText("kâ");
});
