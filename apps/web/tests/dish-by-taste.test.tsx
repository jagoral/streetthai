import type { OrderChange } from "@streetthai/content";
import { orderChangesOf } from "@streetthai/content/order-lines";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { notEverything } from "../src/features/food/dish-words.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { changesOf, packDish } from "./dish-content.ts";
import wideLines from "../../../src/content/fixtures/order-lines.json";
import { frozenCatalog, frozenPack } from "./frozen-pack.ts";
import { boxOf, expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";

/** Two lines with long word meanings, as they were on 26 December 2026. */
const wideChanges = orderChangesOf(wideLines, () => true);

useAppPage("dish-by-taste-test", [390, 844]);

const sizes = [
  [390, 844],
  [1280, 800],
] as const;

test.each(sizes)(
  "at %i x %i a change is said after the order, and a second press takes it back",
  async (width, height) => {
    await page.viewport(width, height);
    const { audio } = await mountApp("/food/som-tam");
    const { change, order, after } = orderOf("som-tam", "less-spicy");
    const button = changeButton("Less spicy");
    await expect.element(button).toHaveAttribute("aria-pressed", "false");
    await button.click();
    await expect.element(button).toHaveAttribute("aria-pressed", "true");
    await expect.element(page.getByText(change.meaning)).toBeVisible();
    await page.getByRole("button", { name: /^Play(:| your order)/ }).click();
    const said = (width < 1000 ? [order, after] : [after]).map(({ clip }) => clip?.url);
    for (const [index] of said.entries()) {
      await expect.poll(() => audio.started).toEqual(said.slice(0, index + 1));
      audio.finish();
    }
    await button.click();
    await expect.element(page.getByText(change.meaning)).not.toBeInTheDocument();
    await page.getByRole("button", { name: /^Play(:| your order)/ }).click();
    expect(audio.started.at(-1)).toBe(order.clip?.url);
  },
);

test("on a laptop Space plays the order after a click on a change, and the change stays", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam");
  await changeButton("Less spicy").click();
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(1);
  await expect.element(changeButton("Less spicy")).toHaveAttribute("aria-pressed", "true");
});

test.each([
  ["Space", " "],
  ["Enter", "{Enter}"],
])("%s works on a change that the Tab key reached", async (_, key) => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam");
  const button = changeButton("Less spicy");
  await expect.element(button).toBeVisible();
  for (let step = 0; step < 40 && document.activeElement !== button.element(); step += 1)
    await userEvent.tab();
  await expect.element(button).toHaveFocus();
  await userEvent.keyboard(key);
  await expect.element(button).toHaveAttribute("aria-pressed", "true");
  await userEvent.keyboard(key);
  await expect.element(button).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toEqual([]);
});

test("one change takes the place of the other", async () => {
  await mountApp("/food/som-tam");
  await changeButton("Less spicy").click();
  await changeButton("No chili").click();
  await expect.element(changeButton("Less spicy")).toHaveAttribute("aria-pressed", "false");
  await expect.element(changeButton("No chili")).toHaveAttribute("aria-pressed", "true");
});

test.each(sizes)(
  "at %i x %i the vendor reads the order and the change, and hears both in this order",
  async (width, height) => {
    await page.viewport(width, height);
    const { audio } = await mountApp("/food/som-tam");
    const { order, after } = orderOf("som-tam", "less-spicy");
    await changeButton("Less spicy").click();
    await page.getByRole("button", { name: "Show the vendor" }).first().click();
    const vendor = page.getByRole("dialog");
    await expect.element(vendor).toBeVisible();
    const words = vendor.element().textContent;
    expect(words).toContain(order.thai);
    expect(words.indexOf(after.thai)).toBeGreaterThan(words.indexOf(order.thai));
    await expect.element(vendor.getByText(/A bit less spicy, please\.$/)).toBeVisible();
    await vendor.getByRole("button", { name: /^Play both out loud/ }).click();
    await expect.poll(() => audio.started).toEqual([order.clip?.url]);
    audio.finish();
    await expect.poll(() => audio.started).toEqual([order.clip?.url, after.clip?.url]);
    audio.finish();
    await expect.element(vendor.getByRole("button", { name: /^Play/ })).toBeVisible();
    expect(audio.started).toHaveLength(2);
  },
);

test("a dish without a recorded change has no button for one, and says why", async () => {
  await mountApp("/food/green-curry");
  await expect.element(page.getByText(/^This curry is often cooked in advance\./)).toBeVisible();
  expect(page.getByRole("group", { name: "Change your order" }).elements()).toEqual([]);
});

test.each([
  ["khao-man-gai", "Usually rich · not spicy, but the sauce is"],
  ["sai-krok-isan", "but the chilies beside it are"],
  ["joke", "Usually soft · light · not spicy, but often peppery"],
  ["hoi-tod", "not spicy, but the sauce is · often peppery"],
  ["pad-thai", "Usually sweet and sour · not spicy, but the chili powder beside it is"],
  ["som-tam", "Usually very spicy · sour · light"],
])("the page of %s says what it is like, over the warning", async (slug, words) => {
  await mountApp(`/food/${slug}`);
  await expect.element(page.getByText(notEverything)).toBeVisible();
  const taste = document.querySelector('[data-slot="taste"]');
  if (taste === null) throw new Error("the page says no taste");
  expect(taste.textContent).toContain(words);
  expect(boxOf(taste).bottom).toBeLessThanOrEqual(
    boxOf(page.getByText(notEverything).element()).top,
  );
});

test.each(frozenPack.dishes.filter(({ slug }) => changesOf(slug).length > 0))(
  "on a common phone the polite words of $slug stand above the buttons",
  async ({ slug }) => {
    await mountApp(`/food/${slug}`);
    const polite = page.getByRole("group", { name: "Your polite word" });
    await expect.element(polite).toBeVisible();
    const footer = document.querySelector('[data-slot="screen-footer"]');
    if (footer === null) throw new Error("the page has no buttons");
    expect(boxOf(polite.element()).bottom).toBeLessThanOrEqual(boxOf(footer).top);
  },
);

test.each([
  [320, 568],
  [375, 667],
])("at %i x %i a chosen change fits the width and is readable", async (width, height) => {
  await page.viewport(width, height);
  await mountApp("/food/tom-yum-goong");
  await changeButton("No coriander").click();
  await expect.element(changeButton("No coriander")).toHaveAttribute("aria-pressed", "true");
  const main = page.getByRole("main").element();
  await settle(main);
  expectNoHorizontalOverflow(main);
  expectReadable(main);
});

test("without the Pass a dish says a line of a paid Topic, and its Phrase Card stays behind the Pass", async () => {
  const { address, router } = await mountApp("/food/som-tam");
  await changeButton("Less spicy").click();
  await expect.element(page.getByText("A bit less spicy, please.")).toBeVisible();
  await router.navigate({ to: "/phrases/$id", params: { id: "less-spicy" } });
  await expect.poll(address).toBe("/plans?phrase=less-spicy");
});

test.each([
  ["pad-see-ew", "More vegetables"],
  ["khao-pad", "Less oil"],
])("on a phone the meanings of %s, %s, stay on the screen", async (slug, name) => {
  await page.viewport(360, 740);
  await mountApp(`/food/${slug}`, {
    content: { ...frozenCatalog, getOrderChanges: async (dish) => wideChanges(dish) },
  });
  await changeButton(name).click();
  await expect.element(changeButton(name)).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => endsOfMeanings().length).toBeGreaterThan(3);
  await expect.poll(() => Math.max(...endsOfMeanings())).toBeLessThanOrEqual(360 - 16);
});

function changeButton(name: string) {
  return page.getByRole("group", { name: "Change your order" }).getByRole("button", { name });
}

function orderOf(slug: string, id: OrderChange["id"]) {
  const change = changesOf(slug).find((candidate) => candidate.id === id);
  if (change === undefined) throw new Error(`${slug} has no ${id}`);
  return { change, order: packDish(slug).sentences.male, after: change.lines.male };
}

function endsOfMeanings(): readonly number[] {
  return [...document.querySelectorAll('[data-slot="word-meaning"]')].map(
    (word) => boxOf(word).right,
  );
}
