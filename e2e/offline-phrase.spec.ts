import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import type { Page } from "@playwright/test";
import { collectConsoleProblems } from "./console-problems.ts";
import { signInWithPass } from "./fake-pass.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 } });

const { phrases, topics } = createContentCatalog("internal", committedLibrary);
const phrase = phrases.findLast(({ access, replies }) => access === "pass" && replies > 0);
const free = phrases.find(({ access, replies }) => access === "free" && replies > 0);
if (phrase === undefined || free === undefined) {
  throw new Error("the library lacks phrases with replies");
}
const { id, meaning } = phrase;
const topicTitle = topics.find((topic) => topic.id === free.topicId)?.title ?? "";

test("the address of a phrase and of its replies opens its page, from the server and without signal", async ({
  page,
  context,
}) => {
  await signInWithPass(page);
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const consoleProblems = collectConsoleProblems(page);
  const reply = page.getByRole("button", { name: "Play their line" });
  for (const [address, back] of [
    [`/phrases/${free.id}/replies?list=topic`, `Back to ${topicTitle}`],
    [`/phrases/${free.id}/replies?set=numbers`, "Back to Numbers"],
  ] as const) {
    await openAddress(page, address);
    await expect(reply).toBeVisible();
    await expect(page.getByRole("link", { name: back })).toBeVisible();
    await expect(page).toHaveURL(address);
  }
  expect(consoleProblems).toEqual([]);

  await context.setOffline(true);

  await openAddress(page, `/phrases/${id}`);
  const title = page.getByRole("heading", { level: 1, name: meaning, exact: true });
  await expect(title).toBeVisible();
  await expect(page.locator('main [data-slot="tone-stroke"]').first()).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();

  await openAddress(page, `/phrases/${id}/replies`);
  await expect(reply).toBeVisible();
  await expect(page).toHaveURL(`/phrases/${id}/replies`);
  expect(consoleProblems.filter((problem) => !problem.startsWith(noNetwork))).toEqual([]);
});

/** Opens an address as a link from another app does, and not through the router. */
async function openAddress(page: Page, path: string): Promise<void> {
  await Promise.all([
    page.waitForURL(path),
    page.evaluate((address) => location.assign(address), path),
  ]);
}

const noNetwork = "Failed to load resource: net::ERR_";
