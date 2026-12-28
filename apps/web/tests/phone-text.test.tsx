import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import { boxOf, settle, textBoxOf } from "./screen-checks.ts";
import { growText, resetText } from "./zoom-text.ts";

useAppPage("phone-text-test", [360, 740]);

afterEach(resetText);

test.each([
  "/",
  "/phrases",
  "/topics/greetings",
  "/phrases/hello",
  "/phrases/words",
  "/phrases/words/numbers",
  "/food/pad-kra-pao",
  "/settings/help",
  "/plans",
  "/prices",
  "/hello",
  "/stall",
  "/sounds",
])("with the text of the phone at 130%, %s holds its words", async (path) => {
  growText(1.3);
  await mountApp(path, { content: todaysCatalog });
  const main = page.getByRole("main").element();
  await settle(main);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  expect(wordsOutside(main)).toEqual([]);
  expect(textWithTouchingLines(main)).toEqual([]);
});

test.each(["/hello#1", "/hello#2", "/hello#3"])(
  "with larger text, %s keeps the meanings on the screen of a small phone",
  async (path) => {
    await page.viewport(320, 568);
    growText(1.3);
    await mountApp(path, { content: todaysCatalog });
    const main = page.getByRole("main").element();
    await settle(main);
    await expect.poll(() => wordsOutside(main)).toEqual([]);
  },
);

test.each([1, 1.3])(
  "at %s times the text size a Phrase Card has room for its meanings",
  async (scale) => {
    growText(scale);
    await mountApp("/phrases/no-chili", { content: todaysCatalog });
    const main = page.getByRole("main").element();
    await settle(main);
    const line = main.querySelector('[data-slot="card-strokes"] .tone-line');
    if (line === null) throw new Error("the card has no line");
    const meanings = [...line.querySelectorAll('span[class*="whitespace-nowrap"]')];
    expect(meanings).toHaveLength(3);
    const lowest = Math.max(...meanings.map((meaning) => boxOf(meaning).bottom));
    expect(lowest).toBeLessThanOrEqual(boxOf(line).bottom + 0.5);
  },
);

test.each([360, 320])("at %spx and 130% the tab bar still names every tab", async (width) => {
  await page.viewport(width, 740);
  growText(1.3);
  await mountApp("/food", { content: todaysCatalog });
  const bar = page.getByRole("navigation", { name: "Main" });
  for (const name of ["Learn", "Phrases", "Food", "Settings"]) {
    const words = bar.getByRole("link", { name }).getByText(name).element();
    expect(boxOf(words).width).toBeGreaterThan(20);
    expect(words.scrollWidth).toBeLessThanOrEqual(words.clientWidth);
    expect(sizeOf(words)).toBeGreaterThan(12);
  }
});

test("at 360px and 130% Food still shows two dishes side by side", async () => {
  growText(1.3);
  await mountApp("/food", { content: todaysCatalog });
  const dishes = document.querySelector(".menu-plates");
  if (dishes === null) throw new Error("Food shows no dishes");
  expect(getComputedStyle(dishes).gridTemplateColumns.split(" ")).toHaveLength(2);
});

test.each([
  ["a phone at its usual size", 360, "1", 16],
  ["a phone at 118%", 360, "1.18", 18.88],
  ["a phone at its largest size", 360, "3.12", 20.8],
  ["a phone with smaller text", 360, "0.82", 16],
  ["a laptop", 1280, "1.3", 16],
])("the text of %s", async (_who, width, scale, size) => {
  await page.viewport(width, 800);
  document.documentElement.style.setProperty("--text-scale", scale);
  expect(sizeOf(document.documentElement)).toBeCloseTo(size, 2);
});

function sizeOf(element: Element): number {
  return Number.parseFloat(getComputedStyle(element).fontSize);
}

/** The texts that reach out of the window. The phrase beside this one waits there. */
function wordsOutside(main: Element): readonly (string | null)[] {
  return [...main.querySelectorAll("*")]
    .filter(({ childNodes }) => [...childNodes].some((node) => node instanceof Text))
    .filter((element) => element.closest('.sr-only, [data-slot="phrase-swipe"] > [inert]') === null)
    .filter((element) => {
      const { left, right } = textBoxOf(element);
      return left < 0 || right > window.innerWidth;
    })
    .map(({ textContent }) => textContent);
}

/** The texts of several lines whose lines stand closer than their letters are high. */
function textWithTouchingLines(main: Element): readonly (string | null)[] {
  return [...main.querySelectorAll("p, h1, h2, h3, a, button, span")]
    .filter(({ children }) => children.length === 0)
    .filter((element) => {
      const text = document.createRange();
      text.selectNodeContents(element);
      const isTight =
        Number.parseFloat(getComputedStyle(element).lineHeight) < sizeOf(element) * 1.05;
      return isTight && text.getClientRects().length > 1;
    })
    .map(({ textContent }) => textContent);
}
