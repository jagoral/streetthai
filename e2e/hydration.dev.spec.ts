import { collectConsoleProblems } from "./console-problems.ts";
import { signInWithPass } from "./fake-pass.ts";
import { firstPhraseTitle } from "./first-phrase.ts";
import { expect, guardNetwork, test } from "./network-guard.ts";

test.use({ isNew: true });

/** Somebody with a word who has not pressed Start, before and after they do. */
const visitors = [
  { marks: { "streetthai.polite-word.v1": "krap" }, title: firstPhraseTitle() },
  { marks: { "streetthai.polite-word.v1": "ka" }, title: firstPhraseTitle() },
  { marks: { "streetthai.started.v1": "1" }, title: "StreetThai" },
] as const;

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

test("the index route hydrates in the stored theme, signed in, without a hydration warning", async ({
  page,
}) => {
  const consoleProblems = collectConsoleProblems(page);
  await page.emulateMedia({ colorScheme: "light" });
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
  await expect(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Account" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(consoleProblems).toEqual([]);

  for (const { marks, title } of visitors) {
    await page.evaluate((kept) => {
      localStorage.removeItem("streetthai.started.v1");
      for (const [key, value] of Object.entries(kept)) localStorage.setItem(key, value);
    }, marks);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(consoleProblems).toEqual([]);
  }
});
