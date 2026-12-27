import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { framesPassed, loadFonts } from "./screen-checks.ts";

useAppPage("wide-meanings", [390, 844]);

const content = createContentCatalog("internal", committedLibrary);
const scope = '[data-slot="tone-syllables"]:has([data-slot="word-meaning"])';

test.each([
  ["a phone", 390, 844, 2],
  ["a laptop", 1280, 800, 1],
])(
  "on %s a meaning wider than its word leaves no hole before the next word",
  async (_, width, height, rowsOfMeaning) => {
    await page.viewport(width, height);
    await mountApp("/phrases/whats-your-name", { content });
    await page.getByRole("button", { name: /I'm Bee\. And you\?/ }).click();
    await expect.poll(() => wordBox("lâ")).toBeDefined();
    await loadFonts();
    await framesPassed();

    const usual = between("pîi", "lâ");
    expect(between("lâ", "kráp")).toBeLessThan(usual * 1.5);

    const [you, whatAbout, polite] = ["you", "what about", "polite word"].map(meaningBox);
    const [word, next] = [wordBox("lâ"), wordBox("kráp")];
    if (!you || !whatAbout || !polite || !word || !next) throw new Error("the line is not there");
    expect(whatAbout.left - you.right).toBeGreaterThan(8);
    expect(polite.left - whatAbout.right).toBeGreaterThan(8);
    expect(whatAbout.left).toBeLessThanOrEqual(word.left + 1);
    expect(whatAbout.right).toBeGreaterThanOrEqual(word.right - 1);
    expect(Math.round(whatAbout.height / polite.height)).toBe(rowsOfMeaning);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
  },
);

/** The space between two words that stand side by side, in px. */
function between(one: string, next: string): number {
  return (wordBox(next)?.left ?? Number.NaN) - (wordBox(one)?.right ?? Number.NaN);
}

function wordBox(text: string): DOMRect | undefined {
  return boxOfText(`${scope} [data-slot="tone-syllable-text"]`, text);
}

/** A meaning in two rows is still one text, so that a screen reader says it as one. */
function meaningBox(text: string): DOMRect | undefined {
  return boxOfText(`${scope} [data-slot="word-meaning"]`, text);
}

function boxOfText(places: string, text: string): DOMRect | undefined {
  const found = [...document.querySelectorAll(places)].find(
    (place) =>
      place.childNodes.length === 1 &&
      place.textContent === text &&
      place.closest("[inert]") === null,
  );
  if (found === undefined) return undefined;
  const range = document.createRange();
  range.selectNodeContents(found);
  return range.getBoundingClientRect();
}
