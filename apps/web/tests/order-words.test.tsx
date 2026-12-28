import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { OrderWords } from "../src/features/food/order-words.tsx";
import { phoneWords } from "../src/features/food/order-slip.tsx";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog, todaysDish } from "./dish-content.ts";
import { boxOf } from "./screen-checks.ts";
import { growText, resetText } from "./zoom-text.ts";

useAppPage("order-words");

afterEach(resetText);

test("larger text on a phone never makes the Thai words of an order smaller, and cuts nothing", async () => {
  const orders = await ordersOfEveryDish();
  const { close } = await mountApp("/food/khao-pad", { content: todaysCatalog });
  await expect.element(page.getByRole("heading", { name: "Khao pad", level: 1 })).toBeVisible();
  const sizes: OrderSpace[] = [];
  for (const width of [320, 360, 390]) {
    await page.viewport(width, 740);
    for (const scale of [1, 1.15, 1.3]) {
      growText(scale);
      const line = document.querySelector('.order-slip [data-slot="order-line"]');
      sizes.push({ phone: width, scale, width: line?.clientWidth ?? 0 });
    }
  }
  await close();

  const usual = new Map<string, number>();
  const wrong: string[] = [];
  for (const { phone, scale, width } of sizes) {
    await page.viewport(phone, 740);
    growText(scale);
    const place = document.createElement("div");
    place.style.width = `${width}px`;
    document.body.append(place);
    const root = createRoot(place);
    flushSync(() =>
      root.render(
        orders.map(({ slug, sentence, isOneRow }) => (
          <section key={slug} data-order={slug}>
            <OrderWords
              sentence={sentence}
              isOneRow={isOneRow}
              largest={isOneRow ? phoneWords.large : phoneWords.inTwoRows}
            />
          </section>
        )),
      ),
    );
    for (const order of place.children) {
      const { order: slug = "" } = order instanceof HTMLElement ? order.dataset : {};
      const [name, size] = [`${slug} at ${phone} px`, smallestSound(order)];
      if (scale === 1) usual.set(name, size);
      if (size < (usual.get(name) ?? 0)) wrong.push(`${name}, text ${scale}: ${size} px`);
      wrong.push(...cutMeanings(order).map((cut) => `${name}, text ${scale}: ${cut}`));
    }
    root.unmount();
    place.remove();
  }
  expect(usual.size).toBe(3 * orders.length);
  expect(orders.length).toBeGreaterThan(25);
  expect(wrong).toEqual([]);
});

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

/** What the page of each dish says first, as its slip shows it. */
async function ordersOfEveryDish() {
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

function cutMeanings(order: Element): readonly string[] {
  const { right } = boxOf(order);
  return [...order.querySelectorAll('[data-slot="word-meaning"]')]
    .filter((meaning) => boxOf(meaning).right > right)
    .map(({ textContent }) => textContent);
}
