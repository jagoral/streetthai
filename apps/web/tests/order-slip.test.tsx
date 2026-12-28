import type { Dish, PhraseLine, ShortOrders } from "@streetthai/content";
import { useEffect, useState } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { changesWith } from "../src/features/food/more-of-meat.ts";
import { createFoodMemory } from "../src/features/food/food-memory.ts";
import { DishScreen } from "../src/features/food/dish-screen.tsx";
import {
  expectNear,
  expectPhase,
  expectStandingOnEachSyllable,
  mountScreen,
  playTo,
  pointAt,
  centreOf,
  slot,
  sound,
  timingOf,
  useRidePage,
} from "./ball-ride-harness.tsx";
import { mountApp } from "./app-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";
import { packDish, todaysCatalog, todaysDish } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { mapStorage } from "./map-storage.ts";
import { shortOrdersOf } from "./short-orders.ts";
import { boxOf, changeSize, loadFonts, pressButton, settle } from "./screen-checks.ts";
import { growText, resetText, zoomText } from "./zoom-text.ts";

afterEach(resetText);

useRidePage([390, 844]);

const extras = await todaysCatalog.getOrderChanges("som-tam");
const quick = quickDish(await todaysDish("som-tam"));
const order = quick.sentences.male;
let changeVoice = () => {};

/** The app once the short orders of pad kra pao and khao pad are recorded. */
const recorded = {
  ...frozenCatalog,
  getOrderChanges: todaysCatalog.getOrderChanges,
  getShortOrders: async (slug: string) => shortOrdersOf(slug),
};

/** The dishes of the frozen library with every meat that is recorded today. */
const allMeats = { ...frozenCatalog, getShortOrders: todaysCatalog.getShortOrders };

test("a dish without a recorded short order has its full line on the slip, and a press on its name says it once", async () => {
  const { audio } = mountSlip(quick);
  await expect.element(play()).toBeVisible();
  expect(document.querySelector('[data-slot="order-line"] [lang="th"]')?.textContent).toBe(
    order.thai,
  );
  await nameOfOrder().click();
  await expect.poll(() => audio.started).toEqual([order.clip?.url]);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  audio.finish();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

const waysOut = {
  "a second press": () => nameOfOrder().click(),
  "a press on Play": () => play().click(),
  "a tap on a word": () => userEvent.click(wordButton()),
  "another line": () =>
    page.getByRole("button", { name: "Play: A bit less spicy, please." }).click(),
  "Show the vendor": () => page.getByRole("button", { name: "Show the vendor" }).click(),
};

test("the line stops while it sounds with a second press, with Play, a word, another line and Show the vendor", async () => {
  const { audio } = mountSlip(quick);
  await page.getByRole("button", { name: "Less spicy" }).click();
  for (const [name, leave] of Object.entries(waysOut)) {
    const before = audio.started.length;
    await pressButton(nameOfOrder());
    await expect
      .poll(() => audio.started.slice(before), { message: name })
      .toEqual([order.clip?.url]);
    const { stops } = audio;
    await leave();
    await expect.poll(() => audio.stops, { message: name }).toBeGreaterThan(stops);
    if (play().query()?.getAttribute("aria-pressed") === "true") await pressButton(play());
  }
  expect(Object.keys(waysOut)).toHaveLength(5);
});

test("with reduced motion the ball stands on each syllable of the order and is home at once", async () => {
  const motion = new FakeRideMotion(true);
  const dish = await todaysDish("khao-soi");
  const { audio } = mountSlip(dish, motion);
  const playing = { audio, motion, line: dish.sentences.male };
  await play().click();
  await expectPhase("waiting");
  sound(playing);
  await expectStandingOnEachSyllable(playing);
  await play().click();
  await expectPhase("home");
  motion.advance();
  expect(motion.running).toBe(false);
  expect(audio.stops).toBe(1);
});

test("a tapped word stands on a tint while it sounds, and plays only its own part", async () => {
  const { audio } = mountSlip(quick);
  await expect.element(play()).toBeVisible();
  const word = page.elementLocator(wordButton());
  await expect.element(word).toHaveAttribute("data-lit", "false");
  await word.click();
  await expect.element(word).toHaveAttribute("data-lit", "true");
  expect(audio.parts).toHaveLength(1);
  expect(audio.started).toEqual([]);
  await expect.element(word).toHaveAttribute("data-lit", "false");
});

test("what the vendor hears stops when their screen closes, because the page has no Stop for it", async () => {
  const { audio } = mountSlip(quick);
  await page.getByRole("button", { name: "Show the vendor" }).click();
  const vendor = page.getByRole("dialog");
  await vendor.getByRole("button", { name: /^Play it out loud/ }).click();
  await expect.poll(() => audio.started).toHaveLength(1);
  const stops = audio.stops;
  await vendor.getByRole("button", { name: "Close" }).click();
  await expect.element(vendor).not.toBeInTheDocument();
  await expect.poll(() => audio.stops).toBeGreaterThan(stops);
});

test.each(["pad-kra-pao", "som-tam", "green-curry"])(
  "the ball rides the strokes of %s and never stands on a letter, also not on its way back",
  async (slug) => {
    const dish = await todaysDish(slug);
    const line = dish.sentences.male;
    const motion = new FakeRideMotion();
    const { audio } = mountSlip(dish, motion);
    const playing = { audio, motion, line };
    await play().click();
    await expectPhase("waiting");
    sound(playing);
    await expectPhase("leaving");
    const { length } = timingOf(line);
    for (let position = 0.1; position < length; position += 0.04) {
      playTo({ ...playing, position });
      expect(lettersUnderBall()).toEqual([]);
    }
    await expectPhase("riding");
    expectNear(centreOf(slot("ball")), pointAt(line, audio.clipTime()?.position ?? 0), 6);
    audio.finish();
    await expectPhase("returning");
    for (let frame = 0; frame < 12; frame += 1) {
      motion.advance(16);
      expect(lettersUnderBall()).toEqual([]);
    }
    await expectPhase("home");
  },
);

test("Play says every line once, one after the other, and the others go pale", async () => {
  const { audio } = mountSlip(quick);
  await page.getByRole("button", { name: "Less spicy" }).click();
  const less = clipOf("less-spicy");
  expect(audio.started).toEqual([]);
  await play().click();
  await expect.poll(() => audio.started).toEqual([order.clip?.url]);
  await expect.poll(paleLines).toEqual([false, true]);
  audio.finish();
  await expect.poll(() => audio.started).toEqual([order.clip?.url, less]);
  await expect.poll(paleLines).toEqual([true, false]);
  audio.finish();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await expect.poll(paleLines).toEqual([false, false]);
  expect(audio.started).toHaveLength(2);
});

test("Slower says again what was said last, a sentence or the whole order", async () => {
  const { audio } = await mountApp("/food/pad-kra-pao", { content: recorded });
  const changes = await todaysCatalog.getOrderChanges("pad-kra-pao");
  const egg = changes.find(({ id }) => id === "fried-egg")?.lines.male.clip?.url;
  const meat = shortOrdersOf("pad-kra-pao")?.orders[0].lines.male.clip?.url;
  const slower = page.getByRole("button", { name: "Slower" });
  const sentence = page.getByRole("button", { name: "Play: Add a fried egg, please." });
  await page.getByRole("button", { name: "Fried egg" }).click();
  await slower.click();
  await expect.poll(() => audio.started).toEqual([meat]);
  await play().click();
  await slower.click();
  await sentence.click();
  await expect.poll(() => audio.started).toEqual([meat, egg]);
  await sentence.click();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await slower.click();
  await expect.poll(() => audio.started).toEqual([meat, egg, egg]);
});

test("Play always says the whole order, also after a new choice and after it was cut short", async () => {
  const { audio } = await mountApp("/food/pad-kra-pao", { content: recorded });
  const [, chicken] = shortOrdersOf("pad-kra-pao")?.orders ?? [];
  const changes = await todaysCatalog.getOrderChanges("pad-kra-pao");
  const egg = changes.find(({ id }) => id === "fried-egg")?.lines.male.clip?.url;
  const spicy = changes.find(({ id }) => id === "less-spicy")?.lines.male.clip?.url;
  const meat = chicken?.lines.male.clip?.url;
  await page.getByRole("button", { name: "Fried egg" }).click();
  await page.getByRole("button", { name: "Less spicy" }).click();
  await chooseMeat("minced pork", "Chicken");
  await play().click();
  await expect.poll(() => audio.started).toEqual([meat]);
  await play().click();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await play().click();
  for (const url of [meat, egg, spicy]) {
    await expect.poll(() => audio.started.at(-1)).toBe(url);
    audio.finish();
  }
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toEqual([meat, meat, egg, spicy]);
});

test("the hint of a new line leaves when the choice is taken back, and when the vendor has heard the order", async () => {
  await page.viewport(320, 568);
  const { audio } = mountSlip(quick);
  const less = page.getByRole("button", { name: "Less spicy", exact: true });
  const hint = page.getByRole("button", { name: /^Show the new line/ });
  await less.click();
  await expect.element(hint).toBeVisible();
  await less.click();
  await expect.element(hint).not.toBeInTheDocument();
  await less.click();
  await page.getByRole("button", { name: "Show the vendor" }).click();
  await page.getByRole("button", { name: /^Play both out loud/ }).click();
  await expect.poll(() => audio.started).toHaveLength(1);
  audio.finish();
  await expect.poll(() => audio.started).toHaveLength(2);
  audio.finish();
  await page.getByRole("button", { name: "Close" }).click();
  await expect.element(play()).toBeVisible();
  await expect.element(hint).not.toBeInTheDocument();
});

test("each sentence of a long order comes into sight when it is said, until somebody scrolls", async () => {
  await page.viewport(390, 664);
  const { audio } = await mountApp("/food/pad-kra-pao", { content: recorded });
  for (const name of ["Fried egg", "Less spicy", "Less oil"])
    await page.getByRole("button", { name, exact: true }).click();
  const large = page.getByRole("button", { name: "Play your order" });
  await large.click();
  for (const place of [0, 1, 2, 3]) {
    await expect.poll(() => audio.started).toHaveLength(place + 1);
    await expect.poll(() => isInSight(place)).toBe(true);
    audio.finish();
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  await large.click();
  await expect.poll(() => audio.started).toHaveLength(5);
  window.scrollTo({ top: 40, behavior: "instant" });
  audio.finish();
  await expect.poll(() => audio.started).toHaveLength(6);
  await settle(page.getByRole("main").element());
  expect(window.scrollY).toBe(40);
});

test("on a small phone a new line under the vendor button is named over it, and a press shows the line", async () => {
  await page.viewport(320, 568);
  const { audio } = await mountApp("/food/pad-kra-pao", { content: recorded });
  await page.getByRole("button", { name: "Fried egg" }).click();
  const show = page.getByRole("button", { name: "Show the new line: Add a fried egg, please." });
  await expect.element(show).toBeVisible();
  await settle(page.getByRole("main").element());
  expect(boxOf(show.element()).bottom).toBeLessThanOrEqual(
    boxOf(page.getByRole("button", { name: "Show the vendor" }).element()).top,
  );
  expect(audio.started).toEqual([]);
  await show.click();
  await expect.element(show).not.toBeInTheDocument();
  const line = document.querySelectorAll('[data-slot="order-line"]')[1];
  if (line === undefined) throw new Error("The egg has no line");
  expect(boxOf(line).bottom).toBeLessThanOrEqual(boxOf(slot("screen-footer")).top);
});

test.each([
  ["pad-kra-pao", "Fried egg"],
  ["pad-thai", "No chili"],
])(
  "on a phone the name of a new line in %s stands there once, and nothing covers it",
  async (slug, choice) => {
    await page.viewport(390, 844);
    await mountApp(`/food/${slug}`, { content: recorded });
    await page.getByRole("button", { name: choice }).click();
    await expect
      .poll(() => document.querySelectorAll('[data-slot="order-line-name"]').length)
      .toBe(2);
    await settle(page.getByRole("main").element());
    const name = document.querySelectorAll('[data-slot="order-line-name"]')[1];
    if (name === undefined) throw new Error("The choice has no line");
    expect(boxOf(name).bottom).toBeLessThanOrEqual(boxOf(slot("screen-footer")).top);
    await whatIsInSight(name);
    await expect.poll(() => document.querySelector('[data-slot="new-line-below"]')).toBeNull();
  },
);

test("a screen reader hears the order after each choice", async () => {
  mountSlip(quick);
  const status = page.getByRole("status");
  await expect.element(status).toHaveAttribute("aria-atomic", "false");
  await expect.element(status).toBeInTheDocument();
  const usual = status.element().textContent;
  await page.getByRole("button", { name: "Less spicy" }).click();
  await expect.poll(() => status.element().textContent).toBe(`${usual} A bit less spicy, please.`);
});

test("another polite word ends the line that runs, and it does not come back with the old one", async () => {
  const { audio } = mountSlip(quick);
  await play().click();
  await expect.poll(() => audio.started).toHaveLength(1);
  changeVoice();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await play().click();
  await expect
    .poll(() => audio.started)
    .toEqual([order.clip?.url, quick.sentences.female.clip?.url]);
});

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i another meat changes the line and the plate in silence, closes the list, and Play and the vendor have the order with it",
  async (width, height) => {
    await page.viewport(width, height);
    const { audio } = await mountApp("/food/pad-kra-pao", { content: recorded });
    const [, chicken, crispy] = shortOrdersOf("pad-kra-pao")?.orders ?? [];
    const usual = plate();
    for (const [before, meat] of [
      ["minced pork", chicken],
      ["chicken", crispy],
    ] as const) {
      await change(before).click();
      await meats()
        .getByRole("button", { name: new RegExp(`${meat?.choice?.name}$`) })
        .click();
      await expect
        .element(page.getByRole("button", { name: `Play: ${meat?.meaning}` }))
        .toBeVisible();
      await expect.element(change(meat?.choice?.name.toLowerCase() ?? "")).toBeVisible();
      await expect.element(meats()).not.toBeInTheDocument();
      expect(plate()).not.toBe(usual);
    }
    expect(audio.started).toEqual([]);
    await pressButton(play());
    await expect.poll(() => audio.started).toEqual([crispy?.lines.male.clip?.url]);
    await page.getByRole("button", { name: "Show the vendor" }).click();
    await expect
      .poll(() => page.getByRole("dialog").element().textContent)
      .toContain(crispy?.lines.male.thai);
  },
);

test("on a laptop the meat under the mouse does not look like the chosen one, the arrows move through the open meats, and Escape closes only them", async () => {
  await page.viewport(1280, 800);
  const { address } = await mountApp("/food/pad-kra-pao", { content: recorded });
  await change("minced pork").click();
  const chosen = meats().getByRole("button", { name: /Minced pork$/ });
  const other = meats().getByRole("button", { name: /Chicken$/ });
  await other.hover();
  await settle(meats().element());
  expect(ground(other.element())).not.toBe(ground(chosen.element()));
  const marked = [...meats().element().querySelectorAll('[data-slot="chosen-mark"]')];
  expect(marked.map((mark) => mark.closest("button"))).toEqual([chosen.element()]);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect.element(other).toHaveFocus();
  expect(address()).toBe("/food/pad-kra-pao");
  await userEvent.keyboard("{Escape}");
  await expect.element(meats()).not.toBeInTheDocument();
  await expect.element(change("minced pork")).toHaveFocus();
  expect(address()).toBe("/food/pad-kra-pao");
  await userEvent.keyboard("{Escape}");
  await expect.poll(address).toBe("/food");
});

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i an order stays as it was chosen after a look at the sounds, and after a look at Food",
  async (width, height) => {
    await page.viewport(width, height);
    const { getSoundIntro } = buildUpCatalog;
    const content = { ...recorded, hasSoundIntro: true, getSoundIntro };
    const { address, router } = await mountApp("/food/pad-kra-pao", { content });
    await chooseMeat("minced pork", "Chicken");
    const egg = page.getByRole("button", { name: "Fried egg" });
    await egg.click();
    await page.getByRole("link", { name: "What the lines and colours mean" }).click();
    await expect.poll(address).toBe("/sounds");
    await page.getByRole("button", { name: "Close" }).click();
    await expect.poll(address).toBe("/food/pad-kra-pao");
    await expect.element(change("chicken")).toBeVisible();
    await expect.element(egg).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("link", { name: "What the lines and colours mean" }).click();
    await expect.poll(address).toBe("/sounds");
    router.history.back();
    await expect.poll(address).toBe("/food/pad-kra-pao");
    await expect.element(change("chicken")).toBeVisible();
    await expect.element(egg).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("link", { name: "Back to Food" }).click();
    await expect.poll(address).toBe("/food");
    await page.getByRole("link", { name: /^Pad kra pao/ }).click();
    await expect.element(change("chicken")).toBeVisible();
    await expect.element(egg).toHaveAttribute("aria-pressed", "true");
  },
);

test("on a phone no wish moves the buttons at any size, with another meat too, and the first sentence names the meat", async () => {
  await page.viewport(320, 640);
  await mountApp("/food/pad-kra-pao", { content: recorded });
  await loadFonts();
  const main = page.getByRole("main").element();
  const group = page.getByRole("group", { name: "Change your order" });
  const place = () => group.element().getBoundingClientRect().top + window.scrollY;
  for (const [width, height, text] of [
    [320, 640, 1],
    [360, 740, 1],
    [390, 844, 1],
    [390, 844, 1.3],
  ] as const) {
    const size = `${width} x ${height}, text ${text}`;
    growText(text);
    await changeSize(width, height);
    await settle(main);
    const before = place();
    const moved: string[] = [];
    const look = async (step: string) => {
      await settle(main);
      if (Math.abs(place() - before) >= 0.5) moved.push(`${step} at ${size}`);
    };
    await chooseMeat("minced pork", "Crispy pork");
    await look("another meat");
    for (const name of ["Fried egg", "Less spicy"]) {
      await pressButton(group.getByRole("button", { name }));
      await look(name);
    }
    expect(namesOfLines()).toEqual([
      "Pad kra pao with crispy pork",
      "Add a fried egg, please.",
      "A bit less spicy, please.",
    ]);
    await pressButton(group.getByRole("button", { name: "Less spicy" }));
    await chooseMeat("crispy pork", "Minced pork");
    await expect
      .poll(namesOfLines)
      .toEqual(["Pad kra pao with minced pork", "Add a fried egg, please."]);
    await pressButton(group.getByRole("button", { name: "Fried egg" }));
    await look("the usual order again");
    expect(moved).toEqual([]);
  }
});

test("on a laptop the title names another meat and moves nothing, and it and the vendor say what is usual only beside the usual meat", async () => {
  await page.viewport(1024, 768);
  await mountApp("/food/pad-kra-pao", { content: recorded });
  for (const [width, height] of [
    [1024, 768],
    [1280, 800],
  ] as const) {
    await changeSize(width, height);
    await expect.element(change("minced pork")).toBeVisible();
    await settle(page.getByRole("main").element());
    expect(otherMeat()).toBe("");
    const before = boxOf(slot("order-line")).top;
    await chooseMeat("minced pork", "Crispy pork");
    await expect.poll(otherMeat).toBe("crispy pork");
    await expect.element(page.elementLocator(slot("added"))).toBeVisible();
    await settle(page.getByRole("main").element());
    expect(boxOf(slot("order-line")).top).toBe(before);
    await chooseMeat("crispy pork", "Minced pork");
  }
  const vendor = page.getByRole("dialog");
  const usually = vendor.getByText(/usually with minced pork/);
  const open = page.getByRole("button", { name: "Show the vendor" });
  await open.click();
  await expect.element(usually).toBeVisible();
  await vendor.getByRole("button", { name: "Close" }).click();
  await chooseMeat("minced pork", "Chicken");
  await pressButton(open);
  await expect.element(vendor.getByText(/with chicken/).first()).toBeVisible();
  await expect.element(usually).not.toBeInTheDocument();
});

test("a dish offers no meat whose plate is not drawn, and keeps its own description", async () => {
  const { description } = packDish("khao-pad");
  await mountApp("/food/khao-pad", { content: recorded });
  await expect
    .element(page.getByRole("button", { name: "Play: Khao pad with pork" }))
    .toBeVisible();
  await expect.element(page.getByText(description)).toBeVisible();
  expect(page.getByRole("button", { name: /^Change / }).elements()).toEqual([]);
});

test("on a phone every meat is in sight above Show the vendor, at every size and with the text twice as large", async () => {
  await page.viewport(360, 640);
  await mountApp("/food/pad-kra-pao", { content: allMeats });
  await expect.element(change("minced pork")).toBeVisible();
  for (const [width, height, zoom] of [
    [360, 640, 1],
    [390, 664, 1],
    [390, 844, 1],
    [320, 568, 1],
    [320, 568, 2],
  ] as const) {
    const size = `${width} x ${height}, zoom ${zoom}`;
    await changeSize(width, height);
    if (zoom > 1) await zoomText(zoom);
    window.scrollTo({ top: 0, behavior: "instant" });
    await settle(page.getByRole("main").element());
    await pressButton(change("minced pork"));
    await expect.element(meats()).toBeVisible();
    await settle(meats().element());
    const covered = [...meatsUnderText()];
    await pressButton(meats().getByRole("button", { name: /Chicken$/ }));
    await pressButton(change("chicken"));
    await settle(meats().element());
    covered.push(...meatsUnderText());
    const all = meats().getByRole("button").elements();
    expect(all).toHaveLength(5);
    const vendor = boxOf(page.getByRole("button", { name: "Show the vendor" }).element());
    const outside = all.filter((meat) => {
      const { left, right, top, bottom } = boxOf(meat);
      return Math.min(left, top) < 0 || right > width || bottom > vendor.top;
    });
    expect({ size, covered, outside }).toEqual({ size, covered: [], outside: [] });
    await pressButton(meats().getByRole("button", { name: /Minced pork$/ }));
    await expect.element(change("minced pork")).toBeVisible();
  }
});

test.each([
  [
    "phone",
    [
      [320, 568],
      [390, 844],
    ],
  ],
  ["laptop", [[1280, 800]]],
] as const)(
  "on a %s the frame of the meat touches no other word and no meaning",
  async (_, sizes) => {
    const [[firstWidth, firstHeight]] = sizes;
    await page.viewport(firstWidth, firstHeight);
    await mountApp("/food/pad-kra-pao", { content: allMeats });
    const names = ["minced pork", "chicken", "crispy pork", "beef", "shrimp"] as const;
    const cut: string[] = [];
    let last: string = names[0];
    for (const [width, height] of sizes) {
      await changeSize(width, height);
      for (const name of names) {
        if (name !== last)
          await chooseMeat(last, `${name.charAt(0).toUpperCase()}${name.slice(1)}`);
        last = name;
        await expect.element(change(name)).toBeVisible();
        await settle(page.getByRole("main").element());
        cut.push(...wordsUnder(change(name).element()).map((text) => `${width}, ${name}: ${text}`));
      }
    }
    expect(cut).toEqual([]);
  },
);

test("on a small phone a tap on each meat of the second row arrives while the order sounds", async () => {
  await page.viewport(320, 568);
  const { audio } = await mountApp("/food/pad-kra-pao", { content: allMeats });
  let last = "minced pork";
  for (const [width, height] of [
    [320, 568],
    [360, 640],
  ] as const) {
    await changeSize(width, height);
    await change(last).click();
    await settle(meats().element());
    const buttons = meats().getByRole("button").elements();
    const firstRow = Math.min(...buttons.map((button) => boxOf(button).top));
    const secondRow = buttons.filter((button) => boxOf(button).top > firstRow + 10);
    const names = secondRow.map((button) => button.lastElementChild?.textContent ?? "");
    expect(names).toContain("Shrimp");
    await meats()
      .getByRole("button", { name: /Chicken$/ })
      .click();
    last = "chicken";
    for (const name of names) {
      await play().click();
      await expect.element(play()).toHaveAttribute("aria-pressed", "true");
      const before = audio.started.length;
      await change(last).click();
      await settle(meats().element());
      const { x, y } = centreOf(
        meats()
          .getByRole("button", { name: new RegExp(`${name}$`) })
          .element(),
      );
      await userEvent.click(document.elementFromPoint(x, y) ?? document.body);
      last = name.toLowerCase();
      await expect.element(change(last)).toBeVisible();
      await expect.element(play()).toHaveAttribute("aria-pressed", "false");
      expect(audio.started).toHaveLength(before);
    }
  }
});

test("a tap on a choice before the app runs counts, as one on Play does, and the vendor reads the chosen meat and every extra in Thai", async () => {
  await mountApp("/food/pad-kra-pao", { content: recorded });
  for (const name of ["Fried egg", "Less spicy", "Play your order"])
    expect(page.getByRole("button", { name }).element().matches("main [data-practice]")).toBe(true);
  await chooseMeat("minced pork", "Crispy pork");
  const buttons = page.getByRole("group", { name: "Change your order" }).getByRole("button");
  for (const extra of buttons.elements()) await pressButton(page.elementLocator(extra));
  await page.getByRole("button", { name: "Show the vendor" }).click();
  const [, , crispy] = shortOrdersOf("pad-kra-pao")?.orders ?? [];
  const changes = await recorded.getOrderChanges("pad-kra-pao");
  const asked = changesWith(changes, "crispy-pork");
  const lines = [crispy, ...asked].map((line) => line?.lines.male.thai);
  const vendor = page.getByRole("dialog");
  await expect.element(vendor).toBeVisible();
  const shown = [...vendor.element().querySelectorAll('[lang="th"]')].map((row) => row.textContent);
  expect(shown.join("")).toBe(lines.join(""));
});

test("on a laptop every sentence of an order stands closer to its own words than to the sentence before, at every size", async () => {
  await page.viewport(1280, 720);
  await mountApp("/food/pad-kra-pao", { content: recorded });
  const wishes = page.getByRole("group", { name: "Change your order" }).getByRole("button");
  await expect.element(wishes.first()).toBeVisible();
  for (const wish of wishes.elements()) await pressButton(page.elementLocator(wish));
  for (const [width, height] of [
    [1280, 720],
    [1350, 770],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await changeSize(width, height);
    await settle(page.getByRole("main").element());
    const lines = [...document.querySelectorAll('[data-slot="order-line"]')];
    expect(lines).toHaveLength(wishes.elements().length + 1);
    const tooFar = lines.flatMap((line, index) => {
      const before = lines[index - 1];
      if (before === undefined) return [];
      const name = boxOf(line.querySelector("button") ?? line);
      const above = name.top - lowest(before, index === 1 ? "word-meaning" : "quiet-words");
      const below = highest(line, "quiet-words") - name.bottom;
      return above > below ? [] : [`line ${index} at ${width} x ${height}`];
    });
    expect(tooFar).toEqual([]);
  }
});

function lowest(line: Element, part: string): number {
  return Math.max(...partsOf(line, part).map(({ bottom }) => bottom));
}

function highest(line: Element, part: string): number {
  return Math.min(...partsOf(line, part).map(({ top }) => top));
}

function partsOf(line: Element, part: string) {
  return [...line.querySelectorAll(`[data-slot="${part}"]`)].map(boxOf);
}

function clipOf(id: string): string | undefined {
  return extras.find((extra) => extra.id === id)?.lines.male.clip?.url;
}

/** The mark on Play for what nobody has heard yet. */
function ground(element: Element): string {
  return getComputedStyle(element).backgroundColor;
}

function paleLines(): readonly boolean[] {
  return [...document.querySelectorAll('[data-slot="order-line"] > div:first-child')].map(
    (line) => getComputedStyle(line).opacity !== "1",
  );
}

/** What stands after the name of the dish in the title. */
function otherMeat(): string {
  return slot("added").textContent;
}

/** What each sentence of the order means. */
function namesOfLines(): readonly string[] {
  return [...document.querySelectorAll('[data-slot="order-line-name"]')].map((name) =>
    name.textContent.trim(),
  );
}

function change(meat: string) {
  return page.getByRole("button", { name: `Change ${meat}`, exact: true });
}

/** The words and meanings that the edge of `frame` cuts or touches. */
function wordsUnder(frame: Element): readonly (string | null)[] {
  const edge = boxOf(frame);
  const texts = document.querySelectorAll(
    '[data-slot="order-line"] :is([data-slot="tone-syllable-text"], [data-slot="word-meaning"])',
  );
  const cut = [...texts].filter((text) => {
    const { left, right, top, bottom } = boxOf(text);
    const isInside = left >= edge.left && right <= edge.right;
    const isAway = right <= edge.left || left >= edge.right;
    return bottom > edge.top && top < edge.bottom && !isInside && !isAway;
  });
  return cut.map(({ textContent }) => textContent);
}

/** The meats whose middle cannot be tapped, because something else lies over it. */
function meatsUnderText(): readonly (string | null)[] {
  const buttons = meats().getByRole("button").elements();
  const covered = buttons.filter((button) => {
    const { x, y } = centreOf(button);
    return !button.contains(document.elementFromPoint(x, y));
  });
  return covered.map(({ textContent }) => textContent);
}

async function chooseMeat(before: string, meat: string): Promise<void> {
  await pressButton(change(before));
  await pressButton(meats().getByRole("button", { name: new RegExp(`${meat}$`) }));
  await expect.element(change(meat.toLowerCase())).toBeVisible();
}

function meats() {
  return page.getByRole("list", { name: "Choose the meat" });
}

/** The file that the open dish is drawn from. */
function plate(): string | undefined {
  return (
    slot("dish-picture").querySelector('[data-layer="always"]')?.getAttribute("href") ?? undefined
  );
}

function lettersUnderBall(): readonly string[] {
  const ball = boxOf(slot("ball"));
  const syllables = [
    ...document.querySelectorAll('[data-ride] [data-slot="tone-syllable-text"]'),
  ].filter((letters) => {
    const text = document.createRange();
    text.selectNodeContents(letters);
    const { left, right, top, height } = text.getBoundingClientRect();
    const isOver = ball.right > left && ball.left < right;
    const end = top + height * inkShareOf(letters);
    return ball.width > 0 && isOver && ball.bottom > top && ball.top < end;
  });
  return syllables.map(({ textContent }) => textContent);
}

/** Where the lowest letter of a syllable ends in the box of its line, from 0 to 1. The tail of a p is lower than an m. */
function inkShareOf(letters: Element): number {
  const pen = new OffscreenCanvas(1, 1).getContext("2d");
  if (pen === null) throw new Error("the browser cannot measure letters");
  pen.font = getComputedStyle(letters).font;
  const { fontBoundingBoxAscent, fontBoundingBoxDescent, actualBoundingBoxDescent } =
    pen.measureText(letters.textContent);
  const line = fontBoundingBoxAscent + fontBoundingBoxDescent;
  return (fontBoundingBoxAscent + actualBoundingBoxDescent) / line;
}

/** A dish whose clips are short, so that the time to say a line is short too. */
function quickDish(dish: Dish): Dish {
  const { male, female } = dish.sentences;
  return { ...dish, sentences: { male: quickly(male), female: quickly(female) } };
}

function quickly<Line extends Pick<PhraseLine, "clip">>(line: Line): Line {
  const { clip } = line;
  if (clip?.timing === undefined) throw new Error("the clip has no timing");
  return { ...line, clip: { ...clip, timing: { ...clip.timing, length: 0.1 } } };
}

function play() {
  return page.getByRole("button", { name: "Play your order" });
}

/** The name of the first line, which says it. */
function nameOfOrder() {
  return page
    .getByRole("listitem")
    .getByRole("button", { name: /^Play: / })
    .first();
}

function wordButton(): Element {
  return slot("word-button");
}

/** Whether a sentence of the order stands whole between the top edge and the bar at the foot. */
function isInSight(place: number): boolean {
  const line = document.querySelectorAll('[data-slot="order-line"]')[place];
  if (line === undefined) return false;
  const { top, bottom } = boxOf(line);
  return top >= 0 && bottom <= boxOf(slot("screen-footer")).top;
}

function mountSlip(dish: Dish, motion?: FakeRideMotion, short?: ShortOrders) {
  const audio = new FakeAudioPlayer();
  const slower = createSlowerStore();
  const food = createFoodMemory(() => mapStorage());
  mountScreen(function OpenDish() {
    const [voice, setVoice] = useState<"male" | "female">("male");
    useEffect(() => {
      changeVoice = () => setVoice("female");
    }, []);
    return (
      <DishScreen
        dish={dish}
        food={food}
        changes={dish.slug === "som-tam" ? extras : []}
        audio={audio}
        slower={slower}
        voice={voice}
        short={short}
        motion={motion}
      />
    );
  });
  return { audio };
}

/** Waits until the browser has told every observer from before what is in sight. */
async function whatIsInSight(element: Element): Promise<void> {
  await new Promise<void>((done) => {
    const observer = new IntersectionObserver(() => {
      observer.disconnect();
      done();
    });
    observer.observe(element);
  });
}

test("on a laptop the arrows move through the wishes that Tab came to, and open no other dish", async () => {
  await page.viewport(1280, 800);
  const { address } = await mountApp("/food/pad-kra-pao", { content: recorded });
  const wishes = page.getByRole("group", { name: "Change your order" }).getByRole("button");
  await expect.element(wishes.first()).toBeVisible();
  const last = wishes.nth(wishes.elements().length - 1);
  focusOn(wishes.first());
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(wishes.nth(1)).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}{ArrowLeft}");
  await expect.element(last).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(wishes.first()).toHaveFocus();
  expect(address()).toBe("/food/pad-kra-pao");
});

test("on a laptop the arrows go on to the next dish after a click on a wish", async () => {
  await page.viewport(1280, 800);
  const { address } = await mountApp("/food/pad-kra-pao", { content: recorded });
  await page.getByRole("button", { name: "Less spicy" }).click();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(address).toMatch(/^\/food\/(?!pad-kra-pao)/);
});

function focusOn(button: Locator): void {
  const element = button.element();
  if (element instanceof HTMLElement) element.focus();
}
