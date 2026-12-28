import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import { boxOf, loadFonts } from "./screen-checks.ts";
import { growText, resetText } from "./zoom-text.ts";

useAppPage("order-words");

afterEach(resetText);

test.each([320, 360, 390])(
  "at %i px larger text never makes the Thai words of an order smaller, and cuts nothing",
  async (width) => {
    await page.viewport(width, 740);
    const { dishes } = await todaysCatalog.loadLists();
    const { router } = await mountApp("/food", { content: todaysCatalog });
    await loadFonts();
    const usual = new Map<string, number>();
    const wrong: string[] = [];
    for (const scale of [1, 1.15, 1.3]) {
      growText(scale);
      window.dispatchEvent(new Event("resize"));
      for (const { slug, name } of dishes) {
        await router.navigate({ to: "/food/$slug", params: { slug } });
        await expect.element(page.getByRole("heading", { name, level: 1 })).toBeVisible();
        const size = smallestSound();
        if (scale === 1) usual.set(slug, size);
        if (size < (usual.get(slug) ?? 0)) wrong.push(`${slug} at ${scale}: ${size} px`);
        wrong.push(...cutMeanings().map((meaning) => `${slug} at ${scale}: ${meaning}`));
      }
      await router.navigate({ to: "/food" });
    }
    expect(wrong).toEqual([]);
  },
);

test("an order that fits in one row at its usual size stays in one row with larger text", async () => {
  await page.viewport(390, 844);
  growText(1.3);
  await mountApp("/food/khao-pad", { content: todaysCatalog });
  await expect.element(page.getByRole("heading", { name: "Khao pad", level: 1 })).toBeVisible();
  expect(document.querySelectorAll('.order-slip [data-slot="stage-row"]')).toHaveLength(1);
  expect(smallestSound()).toBeGreaterThanOrEqual(29);
});

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i the keyboard plays one word of an order, and shows which one",
  async (width, height) => {
    await page.viewport(width, height);
    const { audio, address } = await mountApp("/food/pad-thai", { content: todaysCatalog });
    const words = page.getByRole("group", { name: "Hear one word" }).first().getByRole("button");
    await expect.element(words.first()).toBeInTheDocument();
    await tabTo(words.first().element());
    await expect.poll(outlined).toEqual([0]);
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(words.nth(1)).toHaveFocus();
    await expect.poll(outlined).toEqual([1]);
    await userEvent.keyboard("{Enter}");
    expect(audio.parts).toHaveLength(1);
    expect(audio.started).toEqual([]);
    expect(address()).toBe("/food/pad-thai");
    await userEvent.keyboard("{Tab}");
    await expect.poll(outlined).toEqual([]);
    expect(document.activeElement?.closest('[data-slot="word-keys"]')).toBeNull();
  },
);

async function tabTo(element: Element): Promise<void> {
  for (let presses = 0; presses < 40; presses += 1) {
    await userEvent.keyboard("{Tab}");
    if (document.activeElement === element) return;
  }
  throw new Error("Tab never came to the words");
}

/** Which words stand in the ring of the keyboard. */
function outlined(): readonly number[] {
  return [...document.querySelectorAll('.order-slip [data-slot="word-button"] + span')].flatMap(
    (tint, index) => (getComputedStyle(tint).outlineStyle === "solid" ? index : []),
  );
}

function smallestSound(): number {
  const sounds = document.querySelectorAll('.order-slip [data-slot="tone-syllable-text"]');
  return Math.min(
    ...[...sounds].map((sound) => Number.parseFloat(getComputedStyle(sound).fontSize)),
  );
}

function cutMeanings(): readonly string[] {
  const { right } = boxOf(document.querySelector(".order-slip") ?? document.body);
  return [...document.querySelectorAll('.order-slip [data-slot="word-meaning"]')]
    .filter((meaning) => boxOf(meaning).right > right)
    .map(({ textContent }) => textContent);
}
