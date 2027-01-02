import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("Today where a part of it does not load says so, and Try again brings it", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("streetthai.talks-done.v1", '["evening:1"]'));
  const part = "**/assets/today-open-*.js";
  const failed: string[] = [];
  await page.route(part, async (route) => {
    failed.push(route.request().url());
    await route.abort();
  });
  await page.goto("/");
  await expect.poll(() => failed.length).toBeGreaterThan(0);
  await expect(
    page.getByRole("heading", { level: 1, name: "This page didn't load" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Phrases", exact: true })).toBeVisible();
  await page.unroute(part);
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("button", { name: "Start the talk" }).click();
  await expect(page).toHaveURL("/talk");
});
