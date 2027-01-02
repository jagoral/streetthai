import { collectConsoleProblems } from "./console-problems.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

for (const { address, back } of [
  { address: "/phrases/how-much?list=topic", back: "Back to First words" },
  { address: "/phrases/how-much?set=numbers", back: "Back to Numbers" },
  { address: "/phrases/thank-you-so-much?simple=thank-you", back: "Back to Thank you" },
]) {
  test(`${address} leaves the place alone and takes over the stored page`, async ({ page }) => {
    const consoleProblems = collectConsoleProblems(page);
    await page.goto(address);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.getByRole("link", { name: back, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save phrase" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("streetthai.places.v2"))).toBeNull();
    expect(consoleProblems.filter((problem) => problem !== blockedServiceWorker)).toEqual([]);
  });
}

const blockedServiceWorker = "Service Worker registration blocked by Playwright";
