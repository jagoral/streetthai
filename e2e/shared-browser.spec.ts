import type { Page } from "@playwright/test";
import { landingTitle, startWith } from "./first-steps.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", isNew: true });

test("a second area starts at the landing page, and the first one keeps its polite word and saved phrase", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await startWith(page, "kâ");
  await openPhrase(page);
  const save = page.getByRole("button", { name: "Save phrase" });
  await save.click();
  await expect(page.getByRole("status").getByText("Saved on this device")).toBeVisible();
  const address = page.url();

  await openArea(page, "area-second:", "/");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(landingTitle);
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await startWith(page, "kráp");
  await openPhrase(page);
  await expect(page).toHaveURL(address);
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: /^kráp, polite word/ })).toBeVisible();

  await openArea(page, "", address);
  await expect(page).toHaveURL(address);
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /^kâ, polite word/ })).toBeVisible();
});

/** Leaves the first visit and opens the first phrase of Phrases. */
async function openPhrase(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Leave the talk" }).click();
  await page.getByRole("link", { name: "Phrases", exact: true }).click();
  await page.getByRole("link", { name: "Not spicy, please. Open" }).click();
}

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
