import { startWith } from "./first-steps.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", isNew: true });

test("a browser that blocks the storage of the site still runs the app, and keeps the word until it closes", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await startWith(page, "kâ");
  await page.getByRole("button", { name: "Leave the talk" }).click();
  await page.getByRole("link", { name: "Phrases", exact: true }).click();
  await page.getByRole("link", { name: "Not spicy, please. Open" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Not spicy, please." })).toBeVisible();
  await expect(page.getByRole("button", { name: /^kâ, polite word/ })).toBeVisible();
});
