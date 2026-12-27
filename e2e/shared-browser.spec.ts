import type { Page } from "@playwright/test";
import { startAndSkip } from "./first-phrase.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", isNew: true });

test("a second area starts at the landing page, and the first one keeps its polite word, place and saved phrase", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("button", { name: "kâ", exact: true }).click();
  await startAndSkip(page);
  await page.getByRole("link", { name: /^Start: / }).click();
  const save = page.getByRole("button", { name: "Save phrase" });
  await save.click();
  await expect(page.getByRole("status").getByText("Saved on this device")).toBeVisible();
  const address = page.url();

  await openArea(page, "area-second:", "/");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Speak everyday Thai");
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("button", { name: "kráp", exact: true }).click();
  await startAndSkip(page);
  await page.getByRole("link", { name: /^Start: / }).click();
  await expect(page).toHaveURL(address);
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator('[data-slot="tone-syllables"]').first()).toContainText("kráp");

  await openArea(page, "", address);
  await expect(page).toHaveURL(address);
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-slot="tone-syllables"]').first()).toContainText("kâ");
});

/** What a sign-out or a sign-in does once accounts have areas: the app loads anew in another area. */
async function openArea(page: Page, prefix: string, address: string): Promise<void> {
  const isLoaded = page.waitForEvent("load");
  await page.evaluate(
    ([next, to]) => {
      localStorage.setItem("streetthai.area.v1", next);
      window.location.assign(to);
    },
    [prefix, address] as const,
  );
  await isLoaded;
}
