import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { buildUpCatalog, meantCard } from "./build-up-library.ts";
import { boxOf } from "./screen-checks.ts";

useAppPage("streetthai-word-by-word-test");

const scan = "/phrases/pay-by-scan";
const row = page.getByRole("button", { name: "Word by word" });
const more = page.getByRole("button", { name: "More" });
const words = page.getByRole("list", { name: "Word by word" });

test("on a phone the row opens in place, a tap on a word plays it, and the next phrase keeps it open", async () => {
  await page.viewport(390, 844);
  const { audio, router } = await mountApp(scan, { content: buildUpCatalog });
  await more.click();
  await expect.element(row).toHaveAttribute("aria-expanded", "false");
  const isClosed = () => words.element().closest("[inert]") !== null;
  expect(isClosed()).toBe(true);

  await row.click();
  const said = words.getByRole("button");
  await expect.element(said.first()).toBeVisible();
  expect(isClosed()).toBe(false);
  expect(said.elements().map((word) => word.lastElementChild?.textContent)).toEqual([
    "scan",
    "pay",
    "can",
    "question word",
    "polite word",
  ]);
  await said.first().click();
  const { timing } = meantCard("pay-by-scan").lines.male.clip ?? {};
  expect(audio.parts).toEqual([{ from: 0, to: timing?.ends[1] }]);
  expect(audio.started).toEqual([]);

  await userEvent.keyboard("{Escape}");
  await router.navigate({ to: "/phrases/$id", params: { id: "how-much" } });
  await expect.element(page.getByRole("heading", { name: "How much is this?" })).toBeVisible();
  await more.click();
  await expect.element(row).toHaveAttribute("aria-expanded", "true");
});

test("a phrase without Word Meanings has no row, no switch, and W does nothing", async () => {
  await page.viewport(390, 844);
  await mountApp("/phrases/how-much");
  await more.click();
  await expect.element(page.getByRole("button", { name: "Show to Local" })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();

  await userEvent.keyboard("{Escape}");
  await page.viewport(1280, 800);
  await expect.element(page.getByRole("button", { name: "Show to Local" })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
  await userEvent.keyboard("w");
  expect(document.querySelector('[data-slot="word-meaning"]')).toBeNull();
});

test("on a desktop W puts the meanings under the strokes, moves nothing up or down, and stays on", async () => {
  await page.viewport(1280, 800);
  const { router } = await mountApp(scan, { content: buildUpCatalog });
  await expect.element(row).toHaveAttribute("aria-pressed", "false");
  const card = page.getByRole("button", { name: /^They may say/ }).first();
  const tops = () => [boxOf(firstWord()).top, boxOf(card.element()).top];
  const before = tops();
  await userEvent.keyboard("w");
  await expect.element(row).toHaveAttribute("aria-pressed", "true");
  await expect.poll(meanings).toEqual(["scan", "pay", "can", "question word", "polite word"]);
  expect(tops()).toEqual(before);

  await userEvent.keyboard("1");
  await expect.poll(meanings).toEqual([]);
  await router.navigate({ to: "/phrases/$id", params: { id: "how-much" } });
  await expect.poll(meanings).toContain("how much");
  await row.click();
  await expect.poll(meanings).toEqual([]);
});

function meanings(): readonly (string | null)[] {
  return [...document.querySelectorAll('[data-slot="word-meaning"]')].map((one) => one.textContent);
}

function firstWord(): Element {
  const word = document.querySelector('[data-slot="stage-syllable"]');
  if (word === null) throw new Error("no word stands on the stage");
  return word;
}
