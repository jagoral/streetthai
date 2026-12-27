import type { OrderChange } from "@streetthai/content";
import { orderChangesOf } from "@streetthai/content/order-lines";
import { expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import { notEverything, whatTheLinesAre } from "../src/features/food/dish-words.ts";
import { vowelHelp } from "../src/features/sounds/vowel-help.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { changesOf, packDish, todaysCatalog } from "./dish-content.ts";
import wideLines from "../../../src/content/fixtures/order-lines.json";
import { frozenCatalog, frozenPack } from "./frozen-pack.ts";
import { boxOf, expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";

/** Two lines with long word meanings, as they were on 26 December 2026. */
const wideChanges = orderChangesOf(wideLines, () => true);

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
  await expect.element(page.getByText(change.meaning)).toBeVisible();
  await page.getByRole("button", { name: /^Play:/ }).click();
  await expect.poll(() => audio.started).toEqual([after.clip?.url]);
  audio.finish();
  await button.click();
  await expect.element(page.getByText(change.meaning)).not.toBeInTheDocument();
  await page.getByRole("button", { name: /^Play:/ }).click();
  expect(audio.started.at(-1)).toBe(order.clip?.url);
});

test("on a phone a second press takes an extra back, from the page and from what the vendor hears", async () => {
  const { audio } = await mountApp("/food/som-tam");
  const { change, order } = orderOf("som-tam", "less-spicy");
  await changeButton("Less spicy").click();
  await expect.poll(added).toBe("less spicy");
  await changeButton("Less spicy").click();
  await expect.element(changeButton("Less spicy")).toHaveAttribute("aria-pressed", "false");
  await expect.poll(added).toBe("");
  await page.getByRole("button", { name: "Show the vendor" }).click();
  const vendor = page.getByRole("dialog");
  await vendor.getByRole("button", { name: /^Play it out loud/ }).click();
  await expect.poll(() => audio.started).toEqual([order.clip?.url]);
  await expect.element(vendor.getByText(change.meaning)).not.toBeInTheDocument();
  audio.finish();
  await expect.element(vendor.getByRole("button", { name: /^Play it out loud/ })).toBeVisible();
  expect(audio.started).toHaveLength(1);
});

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
    for (const name of names) await changeButton(name).click();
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
    await vendor.getByRole("button", { name: /^Play all out loud/ }).click();
    const said = lines.map(({ clip }) => clip?.url);
    for (const [index] of said.entries()) {
      await expect.poll(() => audio.started).toEqual(said.slice(0, index + 1));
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

test("on a laptop the whole order stands line by line, and Play all says it", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/pad-kra-pao");
  await expect.element(changeButton("Fried egg")).toBeVisible();
  await changeButton("Fried egg").click();
  await changeButton("Less spicy").click();
  const [egg, spice] = [orderOf("pad-kra-pao", "fried-egg"), orderOf("pad-kra-pao", "less-spicy")];
  await expect.poll(openLine).toContain(spice.change.meaning);
  expect(linesOfOrder()).toEqual(["1", "2", "3"]);
  expect(audio.started).toEqual([]);

  await page.getByRole("button", { name: "Play all" }).click();
  await expect.poll(openLine).toContain(egg.order.thai);
  audio.finish();
  await expect.poll(openLine).toContain(egg.change.meaning);
  audio.finish();
  await expect.poll(openLine).toContain(spice.change.meaning);
  audio.finish();
  await expect
    .element(page.getByRole("button", { name: "Play all" }))
    .toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toEqual([egg.order, egg.after, spice.after].map(({ clip }) => clip?.url));
});

test("on a laptop a click on another line shows it silently, and ends the one that runs", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam");
  const { change, after } = orderOf("som-tam", "less-spicy");
  await changeButton("Less spicy").click();
  await page.getByRole("button", { name: `Play: ${change.meaning}` }).click();
  await expect.poll(() => audio.started).toEqual([after.clip?.url]);
  await closedLine("Som tam").click();
  await expect.poll(openLine).toContain(packDish("som-tam").sentences.male.thai);
  await expect
    .element(page.getByRole("button", { name: "Play: Som tam" }))
    .toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

test("on a laptop the open line says how to say its one new vowel", async () => {
  await page.viewport(1280, 800);
  await mountApp("/food/pad-kra-pao", { content: { ...today, hasSoundIntro: true } });
  await expect.poll(aboutSounds).toContain(vowelHelp["ʉ"]);
  await expect.element(waysToSounds()).toHaveAttribute("href", "/sounds#4");
  await changeButton("Fried egg").click();
  await expect.poll(aboutSounds).toContain(vowelHelp["ə"]);
  expect(aboutSounds()).not.toContain(vowelHelp["ʉ"]);
  await changeButton("Less spicy").click();
  await expect.poll(aboutSounds).toContain(vowelHelp["ɔ"]);
});

test("on a laptop a line with two new vowels stays without help", async () => {
  await page.viewport(1280, 800);
  await mountApp("/food/massaman-curry", { content: { ...today, hasSoundIntro: true } });
  await expect.poll(aboutSounds).toContain(whatTheLinesAre);
  for (const help of Object.values(vowelHelp)) expect(aboutSounds()).not.toContain(help);
  await expect.element(waysToSounds()).toHaveAttribute("href", "/sounds");
});

test.each([0, 1, 2])(
  "on a laptop line %i of the order is still open after a look at the vendor's screen",
  async (place) => {
    await page.viewport(1280, 800);
    await mountApp("/food/pad-kra-pao", { content: loadedAgain });
    await changeButton("Fried egg").click();
    await changeButton("Less spicy").click();
    const spice = orderOf("pad-kra-pao", "less-spicy").change.meaning;
    await expect.poll(openLine).toContain(spice);
    const closed = document.querySelectorAll<HTMLElement>('[data-slot="closed-line"]')[place];
    closed?.click();
    await expect.poll(openLine).toMatch(new RegExp(`^${place + 1}`));
    await page.getByRole("button", { name: "Show the vendor" }).click();
    await expect.element(page.getByRole("dialog")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    await settle(page.getByRole("main").element());
    expect(openLine()).toMatch(new RegExp(`^${place + 1}`));
  },
);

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
  await expect.element(closedLine("No skin, please.")).toBeVisible();
});

test("on a laptop No chili takes the place of Less spicy, also as the line to learn", async () => {
  await page.viewport(1280, 800);
  await mountApp("/food/som-tam");
  const [less, none] = [orderOf("som-tam", "less-spicy"), orderOf("som-tam", "no-chili")];
  await changeButton("Less spicy").click();
  await expect.poll(openLine).toContain(less.change.meaning);
  await changeButton("No chili").click();
  await expect.poll(openLine).toContain(none.change.meaning);
  await expect.element(page.getByText(less.change.meaning)).not.toBeInTheDocument();
});

test("on a laptop an extra that is taken back while its line runs starts nothing", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam");
  const { after } = orderOf("som-tam", "less-spicy");
  await changeButton("Less spicy").click();
  await page.getByRole("button", { name: /^Play:/ }).click();
  await expect.poll(() => audio.started).toEqual([after.clip?.url]);
  await changeButton("Less spicy").click();
  await expect.element(page.getByRole("button", { name: "Play: Som tam" })).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Play: Som tam" }))
    .toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

test("on a laptop a click on a word says only that word, also while the line runs", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountApp("/food/som-tam", { content: today });
  await page.getByRole("button", { name: /^Play:/ }).click();
  await expect.poll(() => audio.started).toHaveLength(1);
  const word = document.querySelector<HTMLElement>('[data-slot="word-button"]');
  if (word === null) throw new Error("no word can be clicked");
  await userEvent.click(word);
  await expect.poll(() => word.dataset["lit"]).toBe("true");
  await expect
    .element(page.getByRole("button", { name: /^Play:/ }))
    .toHaveAttribute("aria-pressed", "false");
  expect(audio.parts).toHaveLength(1);
});

test("taking one change back leaves the other in the order", async () => {
  await mountApp("/food/pad-kra-pao");
  await changeButton("Fried egg").click();
  await changeButton("Less spicy").click();
  await changeButton("Less spicy").click();
  await expect.element(changeButton("Fried egg")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(added).toBe("fried egg");
});

test("no dish offers more extras than stand beside each other under its plate", () => {
  expect(
    Math.max(...frozenPack.dishes.map(({ slug }) => changesOf(slug).length)),
  ).toBeLessThanOrEqual(2);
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
  await expect.poll(added).toBe("less spicy");
  await router.navigate({ to: "/phrases/$id", params: { id: "less-spicy" } });
  await expect.poll(address).toBe("/plans?phrase=less-spicy");
});

test.each([
  ["pad-see-ew", "Lots of vegetables"],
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

function tasteWords(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="taste"] > span > span > span')];
}

function added(): string {
  return document.querySelector('[data-slot="added"]')?.textContent.trim() ?? "no line for it";
}

function waysToSounds(): Locator {
  return page.getByRole("link", { name: "How to read the sounds" });
}

/** What stands under the words about their sounds. */
function aboutSounds(): string | undefined {
  return document.querySelector('[data-slot="about-sounds"]')?.textContent;
}

/** The line that stands large. */
function openLine(): string {
  return (
    document.querySelector("[data-ride-scroller] li:has([data-slot='stage-words'])")?.textContent ??
    ""
  );
}

/** The number of each line of the order. */
function linesOfOrder(): readonly (string | undefined)[] {
  return page
    .getByRole("list", { name: "Your order, line by line" })
    .getByRole("listitem")
    .elements()
    .map(({ textContent }) => /^\d/.exec(textContent)?.[0])
    .filter((place) => place !== undefined);
}

function closedLine(meaning: string) {
  return page.getByRole("listitem").getByRole("button", { name: new RegExp(`${meaning}$`) });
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
