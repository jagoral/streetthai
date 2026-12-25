import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import type { Page } from "@playwright/test";
import { collectConsoleProblems } from "./console-problems.ts";
import { signInWithPass } from "./fake-pass.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 } });

const phrase = createContentCatalog("internal", committedLibrary).phrases.findLast(
  ({ access, replies }) => access === "pass" && replies > 0,
);
if (phrase === undefined) throw new Error("the library lacks a Pass phrase with replies");
const { id, meaning } = phrase;

test("without signal the address of a Pass phrase that was never open shows its card, also after a reload", async ({
  page,
  context,
}) => {
  await signInWithPass(page);
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  const consoleProblems = collectConsoleProblems(page);

  await openAddress(page, `/phrases/${id}`);
  const card = page.locator('[data-slot="phrase-card"]');
  await expect(card).toContainText(meaning.replace(/[.]$/, ""));
  await expect(card.locator('[data-slot="tone-stroke"]').first()).toBeVisible();
  await page.reload();
  await expect(card).toContainText(meaning.replace(/[.]$/, ""));

  await openAddress(page, `/phrases/${id}/replies`);
  await expect(page.locator('[data-slot="tone-stroke"]').first()).toBeVisible();
  await expect(page).toHaveURL(`/phrases/${id}/replies`);
  expect(consoleProblems.filter((problem) => !problem.startsWith(noNetwork))).toEqual([]);

  await openAddress(page, "/phrases/no-such-phrase");
  await expect(page.getByRole("heading", { name: "This page isn't here" })).toBeVisible();
});

/** Opens an address as a link from another app does, and not through the router. */
async function openAddress(page: Page, path: string): Promise<void> {
  await Promise.all([
    page.waitForURL(path),
    page.evaluate((address) => location.assign(address), path),
  ]);
}

const noNetwork = "Failed to load resource: net::ERR_";
