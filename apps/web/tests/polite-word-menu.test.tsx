import { politeWords } from "@streetthai/content";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { phraseCard } from "./ball-ride-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";
import { choosePoliteWord, expectNoHorizontalOverflow, expectTargets } from "./screen-checks.ts";

useAppPage("polite-menu-test", [390, 844]);

const card = phraseCard("less-sweet");
const more = page.getByRole("button", { name: "More" });
const sheet = page.getByRole("dialog", { name: "Polite word" });

test("More on a phrase says the polite word, and its row changes it for the whole app", async () => {
  const local = new Map<string, string>();
  const { audio } = await mountApp("/phrases/less-sweet", { local });
  await more.click();
  await expect.element(page.getByRole("button", { name: "Polite word kráp" })).toBeVisible();

  await choosePoliteWord("female");
  await expect.element(sheet.getByText(card.meaning)).toBeVisible();
  expect(audio.started).toEqual([card.lines.female.clip?.url]);
  await expect.poll(() => local.get(politeWordKey)).toBe("ka");

  await page.getByRole("button", { name: "Close" }).click();
  await expect.element(more).toHaveFocus();
  await more.click();
  await expect.element(page.getByRole("button", { name: "Polite word kâ" })).toBeVisible();
});

test("the last step of a Build-up has the same row", async () => {
  await mountApp("/phrases/build/can#4", { content: buildUpCatalog });
  await more.click();
  await choosePoliteWord("female");
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(more).toHaveFocus();
});

test("on the smallest phone both lines stay inside the sheet", async () => {
  await page.viewport(320, 568);
  await mountApp("/phrases/less-sweet");
  await more.click();
  await page.getByRole("button", { name: "Polite word kráp" }).click();
  await expect.element(sheet.getByRole("radio", { name: politeWords.male.thai })).toBeChecked();
  expectNoHorizontalOverflow(sheet.element());
  expectTargets(sheet.element());
});
