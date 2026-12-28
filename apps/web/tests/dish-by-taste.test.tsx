import type { OrderChange } from "@streetthai/content";
import { dishLinesOf } from "@streetthai/content/order-lines";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { changesWith } from "../src/features/food/more-of-meat.ts";
import { notEverything } from "../src/features/food/dish-words.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { changesOf, packDish, todaysCatalog } from "./dish-content.ts";
import wideLines from "../../../src/content/fixtures/order-lines.json";
import { frozenCatalog, frozenPack } from "./frozen-pack.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  settle,
  pressButton,
} from "./screen-checks.ts";

/** Two lines with long word meanings, as they were on 26 December 2026. */
const wideChanges = dishLinesOf(wideLines, () => true).changes;

const today = {
  ...frozenCatalog,
  getDish: todaysCatalog.getDish,
  listDishes: todaysCatalog.listDishes,
  getOrderChanges: todaysCatalog.getOrderChanges,
};

/** Gives new objects each time, as the app does when it loads a page again. */
const loadedAgain = {
  ...today,
  getOrderChanges: async (slug: string) => structuredClone(await today.getOrderChanges(slug)),
};

useAppPage("dish-by-taste-test", [390, 844]);

const sizes = [
  [390, 844],
  [1280, 800],
] as const;

test("on a laptop a change is said after the order, and a second press takes it back", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam");
  const { change, order, after } = orderOf("som-tam", "less-spicy");
  const button = changeButton("Less spicy");
  await expect.element(button).toHaveAttribute("aria-pressed", "false");
  await button.click();
  await expect.element(button).toHaveAttribute("aria-pressed", "true");
  await expect.element(lineThatSays(change.meaning)).toBeVisible();
  expect(audio.started).toEqual([]);
  await play().click();
  await expect.poll(() => audio.started).toEqual([order.clip?.url]);
  audio.finish();
  await expect.poll(() => audio.started).toEqual([order.clip?.url, after.clip?.url]);
  audio.finish();
  await button.click();
  await expect.element(lineThatSays(change.meaning)).not.toBeInTheDocument();
  await play().click();
  await expect.poll(() => audio.started).toHaveLength(3);
  expect(audio.started.at(-1)).toBe(order.clip?.url);
  audio.finish();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(3);
});

test("on a phone a second press takes an extra back, from the page and from what the vendor hears", async () => {
  const { audio } = await mountApp("/food/som-tam");
  const { change, order } = orderOf("som-tam", "less-spicy");
  await changeButton("Less spicy").click();
  await expect.poll(asked).toEqual(["A bit less spicy, please."]);
  await changeButton("Less spicy").click();
  await expect.element(changeButton("Less spicy")).toHaveAttribute("aria-pressed", "false");
  await expect.poll(asked).toEqual([]);
  await page.getByRole("button", { name: "Show the vendor" }).click();
  const vendor = page.getByRole("dialog");
  await vendor.getByRole("button", { name: /^Play it out loud/ }).click();
  await expect.poll(() => audio.started).toEqual([order.clip?.url]);
  await expect.element(vendor.getByText(change.meaning)).not.toBeInTheDocument();
  audio.finish();
  await expect.element(vendor.getByRole("button", { name: /^Play it out loud/ })).toBeVisible();
  expect(audio.started).toHaveLength(1);
});

test("on a laptop Space says the order and then the change, and the change stays", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam");
  const { order, after } = orderOf("som-tam", "less-spicy");
  await changeButton("Less spicy").click();
  await expect.element(changeButton("Less spicy")).toHaveAttribute("aria-pressed", "true");
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toEqual([order.clip?.url]);
  audio.finish();
  await expect.poll(() => audio.started).toEqual([order.clip?.url, after.clip?.url]);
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

test.each([
  ["Less spicy", "No chili"],
  ["No chili", "Less spicy"],
])(
  "%s and %s say two things about the chili, so the second takes the place of the first",
  async (first, second) => {
    await mountApp("/food/som-tam");
    await changeButton(first).click();
    await changeButton(second).click();
    await expect.element(changeButton(first)).toHaveAttribute("aria-pressed", "false");
    await expect.element(changeButton(second)).toHaveAttribute("aria-pressed", "true");
  },
);

const eggAndLessSpicy = [
  ["Fried egg", "Less spicy"],
  ["Less spicy", "Fried egg"],
] as const;

test.each(
  sizes.flatMap(([width, height]) => eggAndLessSpicy.map((names) => ({ width, height, names }))),
)(
  "at $width x $height $names.0 and $names.1 both reach the vendor, and both are heard",
  async ({ width, height, names }) => {
    await page.viewport(width, height);
    const { audio } = await mountApp("/food/pad-kra-pao");
    for (const name of names) await pressButton(changeButton(name));
    for (const name of names)
      await expect.element(changeButton(name)).toHaveAttribute("aria-pressed", "true");
    const lines = [
      packDish("pad-kra-pao").sentences.male,
      ...names.map((name) => changeNamed("pad-kra-pao", name).lines.male),
    ];
    await page.getByRole("button", { name: "Show the vendor" }).first().click();
    const vendor = page.getByRole("dialog");
    await expect.element(vendor).toBeVisible();
    const words = vendor.element().textContent;
    const places = lines.map(({ thai }) => words.indexOf(thai));
    expect(Math.min(...places)).toBeGreaterThanOrEqual(0);
    expect(places).toEqual(places.toSorted((one, other) => one - other));
    const before = audio.started.length;
    await vendor.getByRole("button", { name: /^Play all out loud/ }).click();
    const said = lines.map(({ clip }) => clip?.url);
    for (const [index] of said.entries()) {
      await expect.poll(() => audio.started.slice(before)).toEqual(said.slice(0, index + 1));
      audio.finish();
    }
  },
);

test.each([
  [360, 640],
  [375, 667],
  [390, 844],
])("at %i x %i the vendor sees every line of the longest order at once", async (width, height) => {
  await page.viewport(width, height);
  await mountApp("/food/pad-kra-pao");
  await changeButton("Fried egg").click();
  await changeButton("Less spicy").click();
  await page.getByRole("button", { name: "Show the vendor" }).first().click();
  const vendor = page.getByRole("dialog");
  await expect.element(vendor).toBeVisible();
  const lines = () => [...vendor.element().querySelectorAll('[data-slot="thai-to-show"]')];
  await expect.poll(() => lines().length).toBe(4);
  await settle(vendor.element());
  const words = vendor.element().querySelector('[data-slot="vendor-words"]');
  if (words === null) throw new Error("the vendor has nothing to read");
  const more = vendor.element().querySelector('[data-slot="more-below"]');
  const end = more === null ? boxOf(words).bottom : boxOf(more).top;
  expect(Math.max(...lines().map((line) => boxOf(line).bottom))).toBeLessThanOrEqual(end);
});

test.each(sizes)(
  "at %i x %i the slip has the order and only what was chosen, in this order, also after a look at the vendor's screen",
  async (width, height) => {
    await page.viewport(width, height);
    await mountApp("/food/pad-kra-pao", { content: loadedAgain });
    const order = packDish("pad-kra-pao").sentences.male.thai;
    const [egg, less] = [
      orderOf("pad-kra-pao", "fried-egg").after.thai,
      orderOf("pad-kra-pao", "less-spicy").after.thai,
    ];
    await expect.poll(linesOfOrder).toEqual([order]);
    await changeButton("Less spicy").click();
    await expect.poll(linesOfOrder).toEqual([order, less]);
    await changeButton("Fried egg").click();
    await expect.poll(linesOfOrder).toEqual([order, less, egg]);
    await page.getByRole("button", { name: "Show the vendor" }).click();
    await expect.element(page.getByRole("dialog")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    expect(linesOfOrder()).toEqual([order, less, egg]);
  },
);

test("No chili takes the place of Less spicy on the slip", async () => {
  await mountApp("/food/som-tam");
  const { order, after: less } = orderOf("som-tam", "less-spicy");
  const { after: none } = orderOf("som-tam", "no-chili");
  await changeButton("Less spicy").click();
  await expect.poll(linesOfOrder).toEqual([order.thai, less.thai]);
  await changeButton("No chili").click();
  await expect.poll(linesOfOrder).toEqual([order.thai, none.thai]);
});

test("on a laptop each dish keeps its own extras while the page is open", async () => {
  await page.viewport(1280, 800);
  const { address } = await mountApp("/food/khao-man-gai", { content: today });
  await changeButton("No skin").click();
  await page.getByRole("link", { name: "Khao kha moo", exact: true }).click();
  await expect.poll(address).toBe("/food/khao-kha-moo");
  await expect.element(changeButton("No skin")).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("link", { name: "Khao man gai", exact: true }).click();
  await expect.poll(address).toBe("/food/khao-man-gai");
  await expect.element(changeButton("No skin")).toHaveAttribute("aria-pressed", "true");
  await expect.element(page.getByRole("button", { name: "Play: No skin, please." })).toBeVisible();
});

test("on a laptop an extra that is taken back while its line runs starts nothing", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam");
  const { order, after } = orderOf("som-tam", "less-spicy");
  await changeButton("Less spicy").click();
  await play().click();
  await expect.poll(() => audio.started).toEqual([order.clip?.url]);
  audio.finish();
  await expect.poll(() => audio.started).toEqual([order.clip?.url, after.clip?.url]);
  await changeButton("Less spicy").click();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(2);
});

test("on a laptop a click on a word says only that word, also while the line runs", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam", { content: today });
  await play().click();
  await expect.poll(() => audio.started).toHaveLength(1);
  const word = document.querySelector<HTMLElement>('[data-slot="word-button"]');
  if (word === null) throw new Error("no word can be clicked");
  await userEvent.click(word);
  await expect.poll(() => word.dataset["lit"]).toBe("true");
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  expect(audio.parts).toHaveLength(1);
});

test("taking one change back leaves the other in the order", async () => {
  await mountApp("/food/pad-kra-pao");
  await changeButton("Fried egg").click();
  await changeButton("Less spicy").click();
  await changeButton("Less spicy").click();
  await expect.element(changeButton("Fried egg")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(asked).toEqual(["Add a fried egg, please."]);
});

test("no dish offers more than five wishes, which stand in two rows under its plate on a phone", () => {
  expect(
    Math.max(
      ...frozenPack.dishes.map(({ slug }) => changesWith(changesOf(slug), undefined).length),
    ),
  ).toBeLessThanOrEqual(5);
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
    const [first, second] = [order.clip?.url, after.clip?.url];
    await vendor.getByRole("button", { name: /^Play both out loud/ }).click();
    await expect.poll(() => audio.started).toEqual([first]);
    audio.finish();
    await expect.poll(() => audio.started).toEqual([first, second]);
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
  "on a common phone the order of $slug begins above Show the vendor",
  async ({ slug }) => {
    await mountApp(`/food/${slug}`);
    await expect.element(play()).toBeVisible();
    const footer = document.querySelector('[data-slot="screen-footer"]');
    if (footer === null) throw new Error("the page has no buttons");
    expect(boxOf(play().element()).bottom).toBeLessThanOrEqual(boxOf(footer).top);
  },
);

test.each(sizes)(
  "at %i x %i no dish page asks for the polite word again",
  async (width, height) => {
    await page.viewport(width, height);
    await mountApp("/food/som-tam");
    await expect.element(play()).toBeVisible();
    expect(politeSwitches()).toEqual([]);
    await page.getByRole("button", { name: "Show the vendor" }).click();
    await expect.element(page.getByRole("dialog")).toBeVisible();
    expect(politeSwitches()).toEqual([]);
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

test.each([
  ["massaman-curry", 360],
  ["khao-kai-jiao", 390],
  ["pad-thai", 360],
  ["sai-krok-isan", 320],
])("no row of the taste of %s begins or ends with a dot at %i px", async (slug, width) => {
  await page.viewport(width, 844);
  await mountApp(`/food/${slug}`);
  await expect.poll(tasteWords).not.toEqual([]);
  const words = tasteWords();
  expect(new Set(words.map((word) => boxOf(word).top)).size).toBeGreaterThan(1);
  const edge = boxOf(words[0]?.closest('[data-slot="taste"]') ?? document.body).left;
  const dots = words.slice(1).map((word, index) => {
    const before = words[index];
    const dot = word.querySelector("span");
    if (before === undefined || dot === null) throw new Error("a word has no dot");
    return {
      isInRow: boxOf(before).top === boxOf(word).top,
      isInSight: boxOf(dot).right > edge + 0.5,
    };
  });
  expect(dots.filter(({ isInRow, isInSight }) => isInRow !== isInSight)).toEqual([]);
});

test("without the Pass a dish says a line of a paid Topic, and its Phrase Card stays behind the Pass", async () => {
  const { address, router } = await mountApp("/food/som-tam");
  await changeButton("Less spicy").click();
  await expect.poll(asked).toEqual(["A bit less spicy, please."]);
  await router.navigate({ to: "/phrases/$id", params: { id: "less-spicy" } });
  await expect.poll(address).toBe("/plans?phrase=less-spicy");
});

test.each([
  ["pad-see-ew", "Lots of vegetables"],
  ["khao-pad", "Less oil"],
])(
  "on a phone the meanings of %s, %s, stay on the screen where somebody learns them",
  async (slug, name) => {
    await page.viewport(360, 740);
    await mountApp(`/food/${slug}`, {
      content: { ...frozenCatalog, getOrderChanges: async (dish) => wideChanges(dish) },
    });
    await changeButton(name).click();
    await expect.element(changeButton(name)).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Learn to say it" }).click();
    await page.getByRole("button", { name: "Whole order" }).click();
    await expect.poll(() => endsOfMeanings().length).toBeGreaterThan(3);
    await expect.poll(() => Math.max(...endsOfMeanings())).toBeLessThanOrEqual(360 - 16);
  },
);

function tasteWords(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="taste"] > span > span > span')];
}

/** What the order asks for after the dish. */
function asked(): readonly string[] {
  const names = document.querySelectorAll('[data-slot="order-line-name"]');
  return [...names].slice(1).map((name) => name.textContent.trim());
}

/** The buttons that would choose a polite word. The one that only says the word of the order is not one of them. */
function politeSwitches(): readonly Element[] {
  return page
    .getByRole("button", { name: /kráp|kâ/ })
    .elements()
    .filter((button) => button.closest('[data-slot="word-keys"]') === null);
}

/** The Thai of each line of the order. */
function linesOfOrder(): readonly (string | undefined)[] {
  return [...document.querySelectorAll('[data-slot="order-line"]')].map(
    (line) => line.querySelector('[lang="th"]')?.textContent,
  );
}

/** The line of the order that says `meaning`. */
function lineThatSays(meaning: string) {
  return page.getByRole("button", { name: `Play: ${meaning}` });
}

function play() {
  return page.getByRole("button", { name: "Play your order" });
}

function changeButton(name: string) {
  return page.getByRole("group", { name: "Change your order" }).getByRole("button", { name });
}

function changeNamed(slug: string, name: string): OrderChange {
  const change = changesOf(slug).find((candidate) => candidate.name === name);
  if (change === undefined) throw new Error(`${slug} has no ${name}`);
  return change;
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
