import { collectConsoleProblems } from "./console-problems.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("the address of a phrase in Saved leaves the place alone and takes over the stored page", async ({
  page,
}) => {
  const consoleProblems = collectConsoleProblems(page);
  await page.goto("/phrases/how-much?list=saved");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByRole("link", { name: "Back to Saved" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save phrase" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("streetthai.places.v1"))).toBeNull();
  expect(consoleProblems.filter((problem) => problem !== blockedServiceWorker)).toEqual([]);
});

const blockedServiceWorker = "Service Worker registration blocked by Playwright";
