import { startAndSkip } from "./first-phrase.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", isNew: true });

test("a browser that blocks the storage of the site still runs the app, and keeps the word until it closes", async ({
  page,
}) => {
  await page.route("https://audio.streetthai.app/**", (route) => route.fulfill({ body: "" }));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("button", { name: "kâ", exact: true }).click();
  await startAndSkip(page);
  await page.getByRole("link", { name: /^Start: / }).click();
  await expect(page.locator('[data-slot="tone-syllables"]').first()).toContainText("kâ");
});
