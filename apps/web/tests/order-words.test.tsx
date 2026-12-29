import type { DishSentence } from "@streetthai/content";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { OrderWords } from "../src/features/food/order-words.tsx";
import { phoneWords } from "../src/features/food/order-slip.tsx";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog, todaysDish } from "./dish-content.ts";
import { boxOf } from "./screen-checks.ts";
import { forceText, growText, resetText } from "./zoom-text.ts";

useAppPage("order-words");

afterEach(resetText);

test("larger text on a phone never makes the Thai words of an order smaller, and cuts nothing", async () => {
  const orders = await ordersOfEveryDish();
  const sizes: OrderSpace[] = [];
  for (const width of [320, 360, 390]) {
    await page.viewport(width, 740);
    const { close } = await mountApp("/food/khao-pad", { content: todaysCatalog });
    await expect.element(page.getByRole("heading", { name: "Khao pad", level: 1 })).toBeVisible();
    for (const scale of [1, 1.15, 1.3]) {
      growText(scale);
      const line = document.querySelector('.order-slip [data-slot="order-line"]');
      sizes.push({ phone: width, scale, width: line?.clientWidth ?? 0 });
    }
    await close();
  }

  const usual = new Map<string, number>();
  const wrong: string[] = [];
  for (const { phone, scale, width } of sizes) {
    await page.viewport(phone, 740);
    growText(scale);
    const { place, remove } = draw(orders, width, (isOneRow) =>
      isOneRow ? phoneWords.large : phoneWords.inTwoRows,
    );
    for (const order of place.children) {
      const [name, size] = [`${nameOf(order)} at ${phone} px`, smallestSound(order)];
      if (scale === 1) usual.set(name, size);
      if (size < (usual.get(name) ?? 0)) wrong.push(`${name}, text ${scale}: ${size} px`);
      wrong.push(...cutWords(order).map((cut) => `${name}, text ${scale}: ${cut}`));
    }
    remove();
  }
  expect(usual.size).toBe(3 * orders.length);
  expect(orders.length).toBeGreaterThan(25);
  expect(wrong).toEqual([]);
});

test("with text twice as large no word is cut or smaller than its meaning, on the page and in the lesson", async () => {
  await page.viewport(320, 640);
  const orders = await ordersOfEveryDish();
  const { dishes } = await todaysCatalog.loadLists();
  const wishes = new Map<string, OrderShown>();
  for (const { slug } of dishes)
    for (const { id, lines } of (await todaysCatalog.getOrderChanges(slug)) ?? [])
      wishes.set(lines.male.thai, { slug: `${slug} ${id}`, sentence: lines.male, isOneRow: true });
  const shown = [...orders, ...wishes.values()];
  expect(shown.length).toBeGreaterThan(orders.length + 10);

  const { close } = await mountApp("/food/khao-pad", { content: todaysCatalog });
  forceText(2);
  await page.getByRole("button", { name: "Learn to say it" }).click();
  await expect.element(page.getByRole("button", { name: "Play this sentence" })).toBeVisible();
  const lesson = document.querySelector('[data-slot="say-it-words"] [data-slot="stage-words"]');
  const width = lesson?.clientWidth ?? 0;
  expect(width).toBeGreaterThan(200);
  await close();

  forceText(2);
  const wrong: string[] = [];
  for (const largest of [phoneWords.large, inWholeOrder]) {
    const { place, remove } = draw(shown, width, () => largest);
    for (const order of place.children) {
      const name = `${nameOf(order)} at ${largest}`;
      const size = smallestSound(order);
      const [meaning] = order.querySelectorAll('[data-slot="word-meaning"]');
      const english = meaning ? Number.parseFloat(getComputedStyle(meaning).fontSize) : 32;
      if (size <= english) wrong.push(`${name}: ${size} px`);
      wrong.push(...cutWords(order).map((cut) => `${name}: ${cut}`));
      if (order.querySelector(brokenWord) !== null) wrong.push(`${name}: a broken word`);
    }
    remove();
  }
  expect(wrong).toEqual([]);
});

test.each([
  ["pad-kra-pao", "Pad kra pao"],
  ["khao-man-gai", "Khao man gai"],
])(
  "in %s the words follow when the text becomes larger while the page is open",
  async (slug, name) => {
    await page.viewport(320, 640);
    await mountApp(`/food/${slug}`, { content: todaysCatalog });
    await expect.element(page.getByRole("heading", { name, level: 1 })).toBeVisible();
    const line = document.querySelector('.order-slip [data-slot="order-line"]');
    if (line === null) throw new Error("The dish has no line");
    const usual = smallestSound(line);
    forceText(2);
    await expect.poll(() => smallestSound(line)).toBeGreaterThan(usual);
    await expect.poll(() => cutWords(line)).toEqual([]);
    resetText();
    await expect.poll(() => smallestSound(line)).toBe(usual);
  },
);

test("an order that fits in one row at its usual size stays in one row with larger text", async () => {
  await page.viewport(390, 844);
  growText(1.3);
  await mountApp("/food/khao-pad", { content: todaysCatalog });
  await expect.element(page.getByRole("heading", { name: "Khao pad", level: 1 })).toBeVisible();
  expect(document.querySelectorAll('.order-slip [data-slot="stage-row"]')).toHaveLength(1);
  expect(smallestSound(document.body)).toBeGreaterThanOrEqual(29);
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

interface OrderSpace {
  readonly phone: number;
  readonly scale: number;
  /** The width of a line on the slip, in px. */
  readonly width: number;
}

interface OrderShown {
  readonly slug: string;
  readonly sentence: DishSentence;
  readonly isOneRow: boolean;
}

/** A row that ends inside a word. */
const brokenWord = '[data-slot="stage-syllable"]:last-child > [data-joins]';

/** The largest words of a sentence in the whole order of the lesson, on a phone. */
const inWholeOrder = 25;

/** Draws all the orders at once in a place of this width. */
function draw(
  orders: readonly OrderShown[],
  width: number,
  largest: (isOneRow: boolean) => number,
) {
  const place = document.createElement("div");
  place.style.width = `${width}px`;
  document.body.append(place);
  const root = createRoot(place);
  flushSync(() =>
    root.render(
      orders.map(({ slug, sentence, isOneRow }) => (
        <section key={slug} data-order={slug}>
          <OrderWords sentence={sentence} isOneRow={isOneRow} largest={largest(isOneRow)} />
        </section>
      )),
    ),
  );
  const remove = () => {
    root.unmount();
    place.remove();
  };
  return { place, remove };
}

function nameOf(order: Element): string {
  return order instanceof HTMLElement ? (order.dataset.order ?? "") : "";
}

/** What the page of each dish says first, as its slip shows it. */
async function ordersOfEveryDish(): Promise<readonly OrderShown[]> {
  const { dishes } = await todaysCatalog.loadLists();
  return Promise.all(
    dishes.map(async ({ slug }) => {
      const { sentences } = await todaysDish(slug);
      const short = await todaysCatalog.getShortOrders(slug);
      return {
        slug,
        sentence: short?.orders[0]?.lines.male ?? sentences.male,
        isOneRow: short !== undefined,
      };
    }),
  );
}

function smallestSound(order: Element): number {
  const sounds = order.querySelectorAll('[data-slot="tone-syllable-text"]');
  return Math.min(
    ...[...sounds].map((sound) => Number.parseFloat(getComputedStyle(sound).fontSize)),
  );
}

function cutWords(order: Element): readonly string[] {
  const { right } = boxOf(order);
  return [...order.querySelectorAll('[data-slot="word-meaning"], [data-slot="tone-syllable-text"]')]
    .filter((word) => boxOf(word).right > right)
    .map(({ textContent }) => textContent);
}
