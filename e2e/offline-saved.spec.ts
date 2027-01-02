import type { Page } from "@playwright/test";
import { expect, test } from "./network-guard.ts";

test("a phrase saved without signal is among the saved lines after the app opens again, still without signal", async ({
  page,
  context,
}) => {
  await page.goto("/phrases/how-much");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);

  await page.getByRole("button", { name: "Save phrase" }).click();
  await expect(page.getByRole("status").getByText("Saved on this device")).toBeVisible();
  await page.reload();
  await toSavedLines(page);
  await expect(page.getByRole("link", { name: "How much is this?" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("link", { name: "How much is this?" })).toBeVisible();
  await expect(page).toHaveURL("/phrases/lines?show=saved");
});

test("a phrase saved while a new release has replaced the database code is stored at the next start", async ({
  page,
}) => {
  const databaseCode = /\/assets\/(db|storage-dexie)-.*\.js/;
  await page.route("**/sw.js", (route) => route.abort());
  await page.route(databaseCode, (route) => route.fulfill({ status: 404 }));
  const missing = page.waitForResponse(databaseCode);
  await page.goto("/phrases/how-much");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  expect((await missing).status()).toBe(404);

  const save = page.getByRole("button", { name: "Save phrase" });
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Back to Buy and pay" }).click();
  await page.goBack();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Couldn't save. Try again.")).toBeHidden();
  await expect(page.getByText("Saved on this device")).toBeHidden();

  await page.unroute(databaseCode);
  await page.reload();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await toSavedLines(page);
  await expect(page.getByRole("link", { name: "How much is this?" })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => Object.keys(localStorage).join(" ")))
    .not.toContain("saved-note");
});

async function toSavedLines(page: Page): Promise<void> {
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Phrases" })
    .click();
  await page.getByRole("link", { name: /^Saved, 1/ }).click();
}
