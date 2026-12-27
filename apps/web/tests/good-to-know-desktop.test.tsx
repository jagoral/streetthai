import { describe, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { note, notedCatalog as content } from "./good-to-know-library.ts";
import {
  boxOf,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  loadFonts,
  settle,
} from "./screen-checks.ts";

const line = page.getByRole("button", { name: `Good to know: ${note.title}`, exact: true });
const box = page.getByRole("dialog", { name: note.title });

useAppPage("good-to-know-desktop-test", [1280, 800]);

test("a click opens the note in silence, and Escape closes only the note", async () => {
  const app = await mountApp("/phrases/how-much", { content });
  await line.click();
  await expect.element(box.getByText(/small sign/)).toBeVisible();
  expectTargets(box.element());
  await expect.element(line).toHaveAttribute("aria-expanded", "true");
  await userEvent.keyboard("{Escape}");
  await expect.element(line).toHaveAttribute("aria-expanded", "false");
  await expect.element(box).not.toBeInTheDocument();
  await expect.element(line).toHaveFocus();
  expect(app.address()).toBe("/phrases/how-much");
  expect(app.audio.started).toEqual([]);
});

test("somebody who asks for less motion sees it open without growing", async () => {
  await mountApp("/phrases/how-much", { content });
  await line.click();
  await expect.element(box).toBeVisible();
  const popup = box.element();
  if (!(popup instanceof HTMLElement)) throw new TypeError("the note is no element of the page");
  popup.style.transition = "none";
  popup.setAttribute("data-starting-style", "");
  expect(getComputedStyle(popup).opacity).toBe("0");
  expect(getComputedStyle(popup).scale).toBe("1");
});

test("the keyboard opens it, and it goes with the learner's line", async () => {
  await mountApp("/phrases/how-much", { content });
  await expect.element(line).toBeVisible();
  line.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(box).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await page.getByRole("button", { name: "They may say: Which one?" }).click();
  await expect.element(box).not.toBeInTheDocument();
  await expect.element(line).not.toBeInTheDocument();
});

test("Close and a click beside it close the note, and nothing else happens", async () => {
  const app = await mountApp("/phrases/how-much", { content });
  await line.click();
  await box.getByRole("button", { name: "Close" }).click();
  await expect.element(box).not.toBeInTheDocument();
  await expect.element(line).toHaveFocus();
  await line.click();
  await expect.element(box).toBeVisible();
  await heading("How much is this?").click();
  await expect.element(box).not.toBeInTheDocument();
  expect(app.address()).toBe("/phrases/how-much");
  expect(app.audio.started).toEqual([]);
});

test("the keys of the page rest while the note is open, and work again after it", async () => {
  const app = await mountApp("/phrases/how-much", { content });
  await line.click();
  await expect.element(box).toBeVisible();
  await userEvent.keyboard("1");
  await userEvent.keyboard("2");
  await expect.element(heading("How much is this?")).toBeVisible();
  await expect.element(box).toBeVisible();
  expect(app.audio.started).toEqual([]);
  await userEvent.keyboard("{Escape}");
  await expect.element(box).not.toBeInTheDocument();
  await userEvent.keyboard("2");
  await expect.element(heading("Which one?")).toBeVisible();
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
  console.log(JSON.stringify(boxOf(box.element())), window.scrollY);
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
    const strokes = [...document.querySelectorAll('main [data-trade="large"] svg')];
    expect(strokes).not.toEqual([]);
    expectNoOverlap([heading("How much is this?").element(), line.element(), box.element()]);
    for (const stroke of strokes) expectNoOverlap([stroke, box.element()]);
    for (const reply of page.getByRole("button", { name: /^They may say/ }).elements()) {
      const [covered, cover] = [boxOf(reply), boxOf(box.element())];
      expect(cover.left).toBeLessThanOrEqual(covered.left + 1);
      expect(cover.top).toBeLessThanOrEqual(covered.top + 1);
      expect(cover.right).toBeGreaterThanOrEqual(covered.right - 1);
      expect(cover.bottom).toBeGreaterThanOrEqual(covered.bottom - 1);
    }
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
