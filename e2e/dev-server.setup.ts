import { expect, test } from "./network-guard.ts";

test("the development server has compiled the app", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true", { timeout: 25_000 });
});
