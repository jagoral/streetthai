import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { note, notedCatalog as content } from "./good-to-know-library.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  loadFonts,
  settle,
  swipeToNext,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

const row = page.getByRole("button", { name: `Good to know: ${note.title}`, exact: true });
const sheet = page.getByRole("dialog", { name: note.title });

useAppPage("good-to-know-phone-test", [390, 844]);

test("a tap opens the note, and Close puts the focus back on the row, all in silence", async () => {
  const app = await mountApp("/phrases/how-much", { content });
  await expect.element(row).toBeVisible();
  await expect.element(sheet).not.toBeInTheDocument();
  await row.click();
  await expect.element(sheet.getByText(/small sign/)).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(row).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much");
  expect(app.audio.started).toEqual([]);
});

test.each(["7-Eleven", "grung-têep"])("%s stays on one line at every width", async (word) => {
  await page.viewport(430, 844);
  await mountApp("/phrases/how-much", { content });
  await row.click();
  const words = sheet.getByText(/small sign/);
  await expect.element(words).toBeVisible();
  const text = words.element().firstChild;
  if (text === null) throw new Error("the note has no text");
  const at = text.textContent?.indexOf(word.slice(0, word.indexOf("-") + 1)) ?? -1;
  expect(at).toBeGreaterThanOrEqual(0);
  const name = document.createRange();
  name.setStart(text, at);
  name.setEnd(text, at + word.length + 1);
  const popup = sheet.element();
  if (!(popup instanceof HTMLElement)) throw new Error("the note has no sheet");
  for (let width = 320; width <= 430; width += 10) {
    popup.style.width = `${width}px`;
    expect(boxOf(popup).width).toBe(width);
    expect(name.getClientRects()).toHaveLength(1);
  }
});

test("the keyboard opens and closes it", async () => {
  await mountApp("/phrases/how-much", { content });
  await expect.element(row).toBeVisible();
  row.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(sheet).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(row).toHaveFocus();
});

test("it stands outside the replies, and a phrase without a note has no row", async () => {
  await mountApp("/phrases/how-much", { content });
  await expect.element(row).toBeVisible();
  const replies = page.getByRole("group", { name: "What they may say back" });
  await expect.element(replies).toBeInTheDocument();
  expect(replies.element().contains(row.element())).toBe(false);
  swipeToNext();
  await expect.element(heading("I'll take it to go, please")).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

test("a phrase without replies has the note alone", async () => {
  await mountApp("/phrases/delicious", { content });
  await expect.element(row).toBeVisible();
  await expect
    .element(page.getByRole("group", { name: "What they may say back" }))
    .not.toBeInTheDocument();
});

describe.each([
  [320, 640, 1],
  [360, 640, 1],
  [390, 844, 1],
  [320, 640, 2],
  [360, 740, 2],
])("at %i x %i with text at %i00%", (width, height, zoom) => {
  test("the row covers nothing, and the whole note can be read", async () => {
    await page.viewport(width, height);
    if (zoom > 1) await zoomText(zoom);
    await mountApp("/phrases/how-much", { content });
    await expect.element(row).toBeVisible();
    await loadFonts();
    const main = page.getByRole("main").element();
    await settle(main);
    expectNoHorizontalOverflow(find('[data-slot="phrase-swipe"] > :not(.left-full)'));
    expectTargets(main);
    expectNoOverlap(["h1", '[data-slot="card-strokes"]', '[data-slot="card-replies"]'].map(find));
    expectReadable(main);
    await row.click();
    await expect.element(sheet).toBeVisible();
    await settle(sheet.element());
    expectNoHorizontalOverflow(sheet.element());
    expectTargets(sheet.element());
    expectReadable(sheet.element());
    expect(boxOf(sheet.element()).top).toBeGreaterThanOrEqual(0);
    document.documentElement.classList.add("dark");
    expectReadable(main);
    expectReadable(sheet.element());
  });
});

function find(selector: string): Element {
  const element = document.querySelector(`main ${selector}`);
  if (element === null) throw new Error(`the card has no ${selector}`);
  return element;
}

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}
