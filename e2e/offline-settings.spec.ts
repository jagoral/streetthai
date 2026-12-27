import { politeWords } from "@streetthai/content";
import { expect, test } from "./network-guard.ts";

test.use({ hasPoliteWord: false });

test("a polite particle chosen offline is still selected after an offline reload", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.evaluate(() => window.location.assign("/settings"));
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  await page.getByRole("link", { name: "Polite word, Not set" }).click();
  const ka = page.getByRole("radio", { name: politeWords.female.thai });
  const krap = page.getByRole("radio", { name: politeWords.male.thai });
  await expect(ka).not.toBeChecked();
  await expect(krap).not.toBeChecked();

  await ka.check();
  await expect(ka).toBeChecked();
  await expect(page.getByRole("link", { name: "Polite word, kâ, open" })).toBeVisible();

  await page.reload();

  await expect(ka).toBeChecked();
  await expect(krap).not.toBeChecked();
  await expect(page.getByRole("link", { name: "Polite word, kâ, open" })).toBeVisible();
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
});
