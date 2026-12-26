import { describe, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { note, notedCatalog as content } from "./good-to-know-library.ts";
import { boxOf, expectNoOverlap, expectReadable, loadFonts, settle } from "./screen-checks.ts";

const line = page.getByRole("button", { name: `Good to know: ${note.title}`, exact: true });
const box = page.getByRole("dialog", { name: "Good to know" });

useAppPage("good-to-know-desktop-test", [1280, 800]);

test("a click opens the note in silence, and Escape closes only the note", async () => {
  const app = await mountApp("/phrases/how-much", { content });
  await line.click();
  await expect.element(box.getByText(/small sign/)).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(box).not.toBeInTheDocument();
  await expect.element(line).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much");
  expect(app.audio.started).toEqual([]);
});

test("the keyboard opens it, and it goes with the learner's line", async () => {
  await mountApp("/phrases/how-much", { content });
  await expect.element(line).toBeVisible();
  line.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(box).toBeVisible();
  await page
    .getByRole("button", { name: "They may say: Which one?" })
    .click({ position: { x: 300, y: 100 } });
  await expect.element(box).not.toBeInTheDocument();
  await expect.element(line).not.toBeInTheDocument();
});

test("another phrase opens with its note closed", async () => {
  await mountApp("/phrases/how-much", { content });
  await line.click();
  await expect.element(box).toBeVisible();
  await page.getByRole("link", { name: /^It was really delicious/ }).click();
  await expect.element(heading("It was really delicious.")).toBeVisible();
  await expect.element(line).toBeVisible();
  await expect.element(box).not.toBeInTheDocument();
  await page.getByRole("link", { name: /^I'll take it to go/ }).click();
  await expect.element(heading("I'll take it to go, please.")).toBeVisible();
  await expect.element(line).not.toBeInTheDocument();
});

test("with the browser's font at 200% the open note stays on the screen", async () => {
  document.documentElement.style.fontSize = "200%";
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  await mountApp("/phrases/how-much", { content });
  await line.click();
  await expect.element(box).toBeVisible();
  await settle(box.element());
  expectInside(1280, 800);
  await expect.element(box.getByText(/small sign/)).toBeVisible();
});

describe.each([
  [1024, 700],
  [1280, 800],
  [1440, 900],
])("at %i x %i", (width, height) => {
  test("the open note stays on the screen and leaves the sentence in sight", async () => {
    await page.viewport(width, height);
    await mountApp("/phrases/how-much", { content });
    await expect.element(line).toBeVisible();
    await loadFonts();
    await settle(page.getByRole("main").element());
    await line.click();
    await expect.element(box).toBeVisible();
    await settle(box.element());
    expectInside(width, height);
    expectNoOverlap([heading("How much is this?").element(), line.element(), box.element()]);
    expectReadable(box.element());
    document.documentElement.classList.add("dark");
    expectReadable(box.element());
  });
});

function expectInside(width: number, height: number): void {
  const { left, right, top, bottom } = boxOf(box.element());
  expect(left).toBeGreaterThanOrEqual(0);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(width);
  expect(bottom).toBeLessThanOrEqual(height);
}

function heading(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}
