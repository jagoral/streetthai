import { collectConsoleProblems } from "./console-problems.ts";
import { signInWithPass } from "./fake-pass.ts";
import { landingTitle } from "./first-steps.ts";
import { expect, guardNetwork, test } from "./network-guard.ts";

test.use({ isNew: true });

const todayTitle = "Your new colleague has a question.";

/**
 * Somebody signed in with a word, who has started or not. The star marks a word that was just chosen, which counts before the
 * one in the database.
 */
const visitors = [
  { path: "/", word: "krap" },
  { path: "/", word: "ka*", hasStarted: true },
];

// PLATFORM: vite@8 compiles the client on the first visit, which can take longer than a check waits.
test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext();
  const guard = await guardNetwork(context);
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true", { timeout: 25_000 });
  await context.close();
  guard.assertNoBlockedRequests();
});

test("the index route hydrates in the stored theme, for a guest and signed in, without a hydration warning", async ({
  page,
}) => {
  const consoleProblems = collectConsoleProblems(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/privacy");
  await page.evaluate(() => {
    localStorage.setItem("theme", "dark");
    localStorage.setItem("streetthai.polite-word.v1", "krap");
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(page.getByRole("heading", { level: 1, name: landingTitle })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(consoleProblems).toEqual([]);

  await page.evaluate(() => localStorage.clear());
  await signInWithPass(page);
  await page.addInitScript(() => {
    if (localStorage.getItem("theme") !== null) return;
    localStorage.setItem("theme", "dark");
    localStorage.setItem("streetthai.started.v1", "1");
    localStorage.setItem(
      "streetthai.places.v2",
      JSON.stringify({ opened: ["how-much"], recent: ["how-much"] }),
    );
  });

  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(page.getByRole("heading", { level: 1, name: todayTitle })).toBeVisible();
  await expect(page.getByRole("link", { name: "Account" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(consoleProblems).toEqual([]);

  for (const { path, word, hasStarted = false } of visitors) {
    await page.evaluate(
      (kept) => {
        localStorage.setItem("streetthai.polite-word.v1", kept.word);
        if (kept.hasStarted) localStorage.setItem("streetthai.started.v1", "1");
        else localStorage.removeItem("streetthai.started.v1");
      },
      { word, hasStarted },
    );
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.getByRole("heading", { level: 1, name: todayTitle })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(consoleProblems).toEqual([]);
  }
});
