import type { Page } from "@playwright/test";
import { expect, test } from "./network-guard.ts";

/** Without a worker the phone stores nothing, as in the first seconds of a first visit. */
test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("a tap without a signal keeps the open page and its place, and works once the signal is back", async ({
  page,
  context,
}) => {
  await open(page, "/phrases");
  const topic = page.locator('a[href^="/topics/"]').last();
  await topic.scrollIntoViewIfNeeded();
  const place = await page.evaluate(() => window.scrollY);
  expect(place).toBeGreaterThan(0);

  await context.setOffline(true);
  await tapInVain(page, () => topic.click());
  await expect(page).toHaveURL("/phrases");
  await expect(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(place);

  await context.setOffline(false);
  await topic.click();
  await expect(page).toHaveURL(/\/topics\//);
  await expect(page.locator('a[href*="/phrases/"]').first()).toBeAttached();
  await page.goBack();
  await expect(page).toHaveURL("/phrases");
});

test("the arrow of a phrase keeps the Topic open without a signal", async ({ page, context }) => {
  await open(page, "/topics/greetings");
  await context.setOffline(true);
  await tapInVain(page, () => page.locator('a[href^="/phrases/"]:visible').first().click());
  await expect(page).toHaveURL("/topics/greetings");
  await expect(page.locator('a[href^="/phrases/"]:visible').first()).toBeVisible();
});

test("a screen whose code a new release replaced loads the page anew, once", async ({ page }) => {
  await open(page, "/phrases");
  await page.route(/\/assets\/topics\._id-.*\.js/, (route) => route.fulfill({ status: 404 }));
  let loads = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest()) loads += 1;
  });
  await page.locator('a[href^="/topics/"]').first().click();
  await expect(page).toHaveURL(/\/topics\//);
  await expect.poll(() => loads).toBe(1);
  await page.waitForLoadState("networkidle");
  expect(loads).toBe(1);
});

async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
}

/** Taps, and waits until the app has asked the server in vain. */
async function tapInVain(page: Page, tap: () => Promise<void>): Promise<void> {
  const asked = page.waitForEvent("requestfailed", {
    predicate: (request) => new URL(request.url()).pathname === "/sw.js",
  });
  await tap();
  await asked;
}
