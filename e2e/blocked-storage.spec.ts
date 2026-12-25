import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("a browser that blocks the storage of the site still runs the app", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.goto("/phrases/how-much");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: /^(Your voice|Voice) Male$/ }).click();
  await expect(page.getByRole("button", { name: /^(Your voice|Voice) Female$/ })).toBeVisible();
});
