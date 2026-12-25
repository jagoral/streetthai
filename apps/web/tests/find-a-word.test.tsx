import type { ContentCatalog } from "@streetthai/content";
import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
} from "./screen-checks.ts";
import { clipOf, manySetsCatalog, wordSetCatalog } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const withPass: AppSetup = {
  content: manySetsCatalog,
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

useAppPage("find-a-word-test");

beforeEach(async () => {
  await resetZoom();
  await page.viewport(390, 844);
});

test("a word plays in place and says its set, and a second tap stops it", async () => {
  const { audio } = await open(withPass);
  await field().fill("co");
  const coconut = page.getByRole("button", { name: /^coconut, .*, Fruit$/ });
  await expect.element(coconut).toBeVisible();
  expect(headings()).toEqual(["Words", "Sets"]);
  await expect.element(page.getByRole("status")).toHaveTextContent("2 words, 1 set");
  await expect.element(page.getByRole("link", { name: "Colours, 10 words" })).toBeVisible();
  await coconut.click();
  expect(audio.started).toEqual([clipOf("word-coconut")]);
  await expect.element(coconut).toHaveAttribute("aria-current", "true");
  await coconut.click();
  await expect.element(coconut).not.toHaveAttribute("aria-current");
});

test("a locked word shows no Thai and opens the Thailand Pass page", async () => {
  const loaded: string[] = [];
  const content: ContentCatalog = {
    ...manySetsCatalog,
    loadWordSet: (id) => {
      loaded.push(id);
      return manySetsCatalog.loadWordSet(id);
    },
  };
  const app = await open({ content });
  await field().fill("co");
  const coconut = page.getByRole("link", { name: "coconut, Fruit, locked" });
  await expect.element(coconut).toBeVisible();
  expect(document.querySelector('[data-slot^="tone-syllable"]')).toBeNull();
  expect(loaded).toEqual([]);
  await coconut.click();
  await expect.poll(app.address).toBe("/plans?set=fruits");
});

test("nothing found says so, and Clear and Escape bring the list back", async () => {
  await open(withPass);
  await field().fill("elephant");
  await expect
    .element(page.getByRole("status"))
    .toHaveTextContent("No word found. Try another English word.");
  expect(headings()).toEqual([]);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect.element(field()).toHaveFocus();
  await expect.element(field()).toHaveValue("");
  expect(headings().length).toBeGreaterThan(1);
  await field().fill("elephant");
  await userEvent.keyboard("{Escape}");
  await expect.element(field()).toHaveValue("");
  await userEvent.keyboard("ma{Enter}");
  await expect.element(field()).not.toHaveFocus();
});

test("what was looked for is still there on the way back from a set, and gone after Phrases", async () => {
  const app = await open(withPass);
  await field().fill("col");
  await page.getByRole("link", { name: "Colours, 10 words" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Colours" })).toBeVisible();
  await page.getByRole("link", { name: "Back to Words" }).click();
  await expect.element(field()).toHaveValue("col");
  await expect.element(page.getByRole("link", { name: "Colours, 10 words" })).toHaveFocus();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe("/phrases");
  await page.getByRole("link", { name: /^Words/ }).click();
  await expect.element(field()).toHaveValue("");
});

test("words that did not load lead to their set, and Try again brings their Thai", async () => {
  let isOffline = true;
  const content: ContentCatalog = {
    ...manySetsCatalog,
    loadWordSet: (id) =>
      isOffline ? Promise.reject(new Error("offline")) : manySetsCatalog.loadWordSet(id),
  };
  await open({ ...withPass, content });
  await field().fill("mango");
  await expect.element(page.getByText("The Thai words did not load.")).toBeVisible();
  await expect.element(page.getByRole("link", { name: "mango, Fruit" })).toBeVisible();
  isOffline = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.element(page.getByRole("button", { name: /^mango, high/ })).toBeVisible();
});

test("with fewer than 20 sets there is no field", async () => {
  await mountApp("/phrases/words", { ...withPass, content: wordSetCatalog });
  await expect.element(page.getByRole("heading", { level: 1, name: "Words" })).toBeVisible();
  await expect.element(field()).not.toBeInTheDocument();
});

test.each([
  [390, 1],
  [360, 2],
])("at %i px and text times %i all fits and is large enough", async (width, zoom) => {
  await page.viewport(width, 844);
  await zoomText(zoom);
  await open(withPass);
  await field().fill("bl");
  await expect.element(page.getByRole("button", { name: /^dark blue/ })).toBeVisible();
  const main = page.getByRole("main").element();
  await settle(main);
  expectNoHorizontalOverflow(main);
  expectTargets(main);
  expectReadable(main);
});

test("on a desktop the list finds words beside the open set, and the arrows go through them", async () => {
  await page.viewport(1280, 800);
  const { audio, address } = await open(withPass);
  await field().click();
  await userEvent.keyboard("mang{ArrowDown}");
  const mango = page.getByRole("button", { name: /^mango,.*Fruit$/ });
  await expect.element(mango).toHaveFocus();
  expect(audio.started).toEqual([]);
  await userEvent.keyboard("{Enter}");
  expect(audio.started).toEqual([clipOf("word-mango")]);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(page.getByRole("button", { name: /^mangosteen,.*Fruit$/ })).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}{ArrowUp}");
  await expect.element(field()).toHaveFocus();
  expect(audio.started).toHaveLength(1);
  expect(address()).toBe("/phrases/words");
  await userEvent.keyboard("{Escape}");
  await expect.element(field()).toHaveValue("");
  expect(address()).toBe("/phrases/words");
  await userEvent.keyboard("{Escape}{Escape}");
  await expect.poll(address).toBe("/phrases");
});

test("on a desktop a found word ends Play all, also during the Learner's turn", async () => {
  await page.viewport(1280, 800);
  const { audio, clock } = await open(withPass);
  await field().fill("mang");
  const mango = page.getByRole("button", { name: /^mango,.*Fruit$/ });
  await expect.element(mango).toBeVisible();
  await page.getByRole("button", { name: "Play all" }).click();
  const release = clock.hold();
  audio.finish();
  await expect.poll(() => shownTurns()).toBe(1);
  await mango.click();
  await expect.element(page.getByRole("button", { name: "Play all" })).toBeVisible();
  release();
  expect(audio.started.at(-1)).toBe(clipOf("word-mango"));
  await expect.element(mango).toHaveAttribute("aria-current", "true");
});

async function open(setup: AppSetup): Promise<MountedApp> {
  const app = await mountApp("/phrases/words", setup);
  await expect.element(field()).toBeVisible();
  return app;
}

function field() {
  return page.getByRole("searchbox", { name: "Find a word" });
}

function headings(): (string | null)[] {
  return [...document.querySelectorAll("main h2")]
    .filter((heading) => heading.checkVisibility())
    .map(({ textContent }) => textContent);
}

function shownTurns(): number {
  return [...document.querySelectorAll('[data-slot="your-turn"]')].filter(
    (line) => getComputedStyle(line).visibility === "visible",
  ).length;
}
