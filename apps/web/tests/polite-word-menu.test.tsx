import { politeWords } from "@streetthai/content";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { phraseCard } from "./ball-ride-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";
import { frozenCatalog } from "./frozen-pack.ts";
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

test.each([
  ["a phrase", "/phrases/less-sweet", {}],
  ["the last step of a Build-up", "/phrases/build/can#4", { content: buildUpCatalog }],
])(
  "on a laptop %s has the row behind More, and a window for the change",
  async (_, path, setup) => {
    await page.viewport(1280, 800);
    const local = new Map<string, string>();
    const { audio } = await mountApp(path, { ...setup, local });
    await expect.element(more).toBeVisible();
    expect(page.getByRole("group", { name: "Polite word" }).query()).toBeNull();
    await more.click();
    await expect.element(page.getByRole("dialog", { name: "More" })).toHaveFocus();
    await choosePoliteWord("female");
    expect(audio.started).toHaveLength(1);
    await expect.poll(() => local.get(politeWordKey)).toBe("ka");
    expectNoHorizontalOverflow(sheet.element());
    await userEvent.keyboard("{Escape}");
    await expect.element(sheet).not.toBeInTheDocument();
    await userEvent.keyboard(" ");
    expect(audio.started).toHaveLength(2);
  },
);

test("on a laptop a step without a polite word has no More, as on a phone", async () => {
  await page.viewport(1280, 800);
  await mountApp("/phrases/build/can", { content: buildUpCatalog });
  await expect.element(page.getByRole("heading", { name: "Can", exact: true })).toBeVisible();
  expect(more.query()).toBeNull();
});

test("on a laptop the keys lead into the menu and back to its button", async () => {
  await page.viewport(1280, 800);
  await mountApp("/phrases/less-sweet");
  await expect.element(more).toBeVisible();
  const button = more.element();
  if (button instanceof HTMLElement) button.focus();
  await userEvent.keyboard("{Enter}");
  const row = page.getByRole("button", { name: "Polite word kráp" });
  await expect.element(row).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(sheet).toBeVisible();
  await expect.poll(() => sheet.element().contains(document.activeElement)).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(more).toHaveFocus();
});

test.each(["/phrases", `/topics/${frozenCatalog.topics[0]?.id}`])(
  "on a laptop %s plays its line with the chosen word and shows no switch",
  async (path) => {
    await page.viewport(1280, 800);
    const { audio } = await mountApp(path, { local: new Map([[politeWordKey, "ka"]]) });
    await page.getByRole("button", { name: "Play: How much is this?" }).click();
    await expect.poll(() => audio.started).toEqual([phraseCard("how-much").lines.female.clip?.url]);
    expect(page.getByRole("button", { name: "kráp", exact: true }).query()).toBeNull();
    expect(page.getByText("Polite word").query()).toBeNull();
  },
);
