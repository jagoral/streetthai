import type { Page } from "@playwright/test";
import { startWith } from "./first-steps.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, isNew: true });

test("a new version waits through the first visit and opens with the next tab", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await startWith(page, "kâ");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Hello!");
  await page.evaluate(() => Object.assign(window, { isSamePage: true }));

  await takeOver(page);
  await page.waitForLoadState("networkidle");
  expect(await isSamePage(page)).toBe(true);
  await expect(title).toHaveText("Hello!");
  await page.getByRole("button", { name: "Leave the talk" }).click();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav).toBeVisible();
  expect(await isSamePage(page)).toBe(true);

  await nav.getByRole("link", { name: "Phrases" }).click();
  await expect.poll(() => isSamePage(page)).toBe(false);
  await expect(page).toHaveURL("/phrases");
  await expect(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

/**
 * Lets a new version take over the open page, and waits until it has done so. The worker of another address
 * is a new version for the browser. Chromium looks for a changed `sw.js` by itself, at no fixed time.
 */
async function takeOver(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const change = new Promise((resolve) => {
      navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true });
    });
    await navigator.serviceWorker.register("/sw.js?next", { scope: "/" });
    await change;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
}

function isSamePage(page: Page): Promise<boolean> {
  return page.evaluate(() => Reflect.has(window, "isSamePage")).catch(() => false);
}
