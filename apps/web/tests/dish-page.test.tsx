import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { inMenuOrder } from "../src/features/food/dish-groups.ts";
import { notEverything } from "../src/features/food/dish-words.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { worstCaseDish } from "./dish-content.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { boxOf, expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";
import { manySetsCatalog } from "./word-set-library.ts";

const content = {
  ...manySetsCatalog,
  getDish: frozenCatalog.getDish,
  listDishes: frozenCatalog.listDishes,
  getOrderChanges: frozenCatalog.getOrderChanges,
};

useAppPage("dish-page-test", [390, 844]);

afterEach(resetZoom);

test.each([
  ["?list=words", "Back to Words", "/phrases/words"],
  ["", "Back to Food", "/food"],
  ["?list=saved", "Back to Food", "/food"],
])("on a phone, Back on /food/khao-soi%s is %s", async (search, name, address) => {
  const app = await mountApp(`/food/khao-soi${search}`, { content });
  await page.getByRole("link", { name, exact: true }).click();
  await expect.poll(app.address).toBe(address);
});

test("on a desktop, the arrow and Escape lead back to the search, also from the next dish", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/food/khao-soi?list=words", { content });
  const back = page.getByRole("link", { name: "Back to Words", exact: true });
  await expect.element(back).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(app.address).toMatch(/^\/food\/(?!khao-soi).*\?list=words$/);
  await expect.element(back).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toMatch(/^\/phrases\/words/);
});

test("on a desktop, Escape on a dish from the menu leads to Food", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/food/khao-soi", { content });
  await expect.element(page.getByRole("link", { name: "Back to Food", exact: true })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe("/food");
});

test("on a desktop, Escape leads back to the place in Food, and to the dish that the arrows went on to", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/food", { content });
  const som = page.getByRole("link", { name: "Som tam", exact: true });
  await expect.element(som).toBeInTheDocument();
  som.element().scrollIntoView({ block: "end", behavior: "instant" });
  await expect.poll(() => window.scrollY).toBeGreaterThan(600);
  const place = window.scrollY;
  await som.click();
  await expect.poll(app.address).toBe("/food/som-tam");
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe("/food");
  await expect.element(som).toHaveFocus();
  await expect.poll(() => window.scrollY).toBe(place);

  await userEvent.keyboard("{Enter}");
  await expect.poll(app.address).toBe("/food/som-tam");
  const first = page.getByRole("link", { name: "Khao mok gai", exact: true });
  const menu = inMenuOrder(await frozenCatalog.listDishes());
  const steps = menu.findIndex(({ slug }) => slug === "som-tam");
  await userEvent.keyboard("{ArrowUp}".repeat(steps));
  await expect.poll(app.address).toBe("/food/khao-mok-gai");
  await userEvent.keyboard("{Escape}");
  await expect.element(first).toHaveFocus();
  await expect.element(first).toBeInViewport();
});

test.each([
  [390, "Show the vendor"],
  [1280, "Show the vendor"],
])("at %i px the browser's Back closes %s and stays on the dish", async (width, name) => {
  await page.viewport(width, 800);
  const app = await mountApp("/food/khao-soi", { content, before: ["/food"] });
  const trigger = page.getByRole("button", { name }).first();
  const shown = page.getByRole("dialog");
  await trigger.click();
  await expect.element(shown).toBeVisible();
  expect(app.address()).toBe("/food/khao-soi");
  app.router.history.back();
  await expect.element(shown).not.toBeInTheDocument();
  expect(app.address()).toBe("/food/khao-soi");
  await expect.element(trigger).toHaveFocus();
  app.router.history.back();
  await expect.poll(app.address).toBe("/food");
});

test.each(["Close", "{Escape}"])(
  "after %s, the browser's Back leads from the dish to Food at once",
  async (way) => {
    const app = await mountApp("/food/khao-soi", { content, before: ["/food"] });
    await page.getByRole("button", { name: "Show the vendor" }).click();
    const shown = page.getByRole("dialog");
    await expect.element(shown).toBeVisible();
    if (way === "Close") await shown.getByRole("button", { name: way }).click();
    else await userEvent.keyboard(way);
    await expect.element(shown).not.toBeInTheDocument();
    await expect.poll(() => app.router.history.location.state.shownOver).toBeUndefined();
    expect(app.address()).toBe("/food/khao-soi");
    app.router.history.back();
    await expect.poll(app.address).toBe("/food");
  },
);

test.each([390, 1280])(
  "at %i px a dish says what it is, there and for the vendor",
  async (width) => {
    await page.viewport(width, 800);
    await mountApp("/food/khao-soi", { content });
    const dish = await frozenCatalog.getDish("khao-soi");
    if (dish === undefined) throw new Error("the pack has no Khao soi");
    await expect.element(page.getByRole("main").getByText(dish.description)).toBeVisible();
    await expect.element(page.getByText(notEverything)).toBeVisible();
    expect(document.querySelector('main [data-slot="dish-picture"]')).not.toBeNull();
    await page.getByRole("button", { name: "Show the vendor" }).first().click();
    await expect.element(page.getByRole("dialog").getByText(dish.description)).toBeVisible();
    await expect.element(page.getByRole("dialog").getByText(notEverything)).toBeVisible();
  },
);

test.each([
  [390, "light"],
  [390, "dark"],
  [1280, "light"],
  [1280, "dark"],
] as const)(
  "at %i px in %s the warning is small and quiet, ends the page and can be read",
  async (width, theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await page.viewport(width, 800);
    await mountApp("/food/khao-soi", { content });
    const line = page.getByRole("main").getByText(notEverything);
    await expect.element(line).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    const warning = line.element();
    expect(warning.closest("[aria-hidden], details")).toBeNull();
    expect(warning.parentElement?.lastElementChild).toBe(warning);
    expect(warning.parentElement?.querySelectorAll(":scope > p > svg")).toHaveLength(0);
    const small = page.getByRole("main").getByText("AI voice").element();
    expect(getComputedStyle(warning).fontSize).toBe(getComputedStyle(small).fontSize);
    expect(getComputedStyle(warning).color).toBe(getComputedStyle(small).color);
    expectReadable(main);
  },
);

test.each([
  [320, 568, 1],
  [360, 740, 2],
  [390, 844, 1],
  [1440, 900, 1],
])(
  "at %i x %i and zoom %i the warning ends the list of Food, free of the tab bar, also when no dish suits",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    const spicy = (await frozenCatalog.listDishes()).filter(({ slug }) => slug === "som-tam");
    await mountApp("/food", { content: { ...content, listDishes: async () => spicy } });
    const main = page.getByRole("main");
    const warning = main.getByText(notEverything);
    await expect.element(warning).toBeVisible();
    if (zoom > 1) await zoomText(zoom);
    const expectAtTheEnd = async () => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      await settle(main.element());
      const { left, right, bottom } = boxOf(warning.element());
      const bar = document.querySelector('[data-slot="tab-bar"]');
      const end = bar?.checkVisibility() ? boxOf(bar).top : height;
      expect(bottom).toBeLessThanOrEqual(end);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(width);
      expect(main.element().lastElementChild).toBe(warning.element());
    };
    await expectAtTheEnd();
    await main.getByRole("button", { name: "Not spicy" }).click();
    await expect
      .element(main.getByRole("heading", { level: 2 }))
      .toHaveTextContent("Not spicy: 0 dishes");
    await expectAtTheEnd();
    expectReadable(main.element());
  },
);

test("on a phone the arrow leads back to the place in Food where the dish was opened", async () => {
  await page.viewport(390, 640);
  const app = await mountApp("/food", { content });
  const row = page.getByRole("link", { name: "Boat noodles", exact: true });
  await expect.element(row).toBeInTheDocument();
  const scrolled = new Promise((resolve) => {
    document.addEventListener("scroll", () => requestAnimationFrame(resolve), { once: true });
  });
  row.element().scrollIntoView({ block: "center" });
  await scrolled;
  const place = window.scrollY;
  expect(place).toBeGreaterThan(300);
  row.element().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await page.getByRole("link", { name: "Back to Food", exact: true }).click();
  await expect.poll(app.address).toBe("/food");
  await expect.poll(() => window.scrollY).toBe(place);
});

const lessonLines = () =>
  document.querySelectorAll('[aria-labelledby="learn-to-say-it"] [data-slot="tone-syllables"]')
    .length;
const pageWidth = () => document.documentElement.scrollWidth;

test.each([
  [320, 568, 1],
  [360, 740, 2],
  [1024, 768, 1],
  [1280, 800, 1],
])(
  "at %i x %i and zoom %i the longest line about a dish is all there",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    const { description } = worstCaseDish();
    const getDish: typeof frozenCatalog.getDish = async (slug) => {
      const dish = await frozenCatalog.getDish(slug);
      return dish && { ...dish, description };
    };
    await mountApp("/food/pad-kra-pao", { content: { ...content, getDish } });
    const line = page.getByRole("main").getByText(description);
    await expect.element(line).toBeVisible();
    if (zoom > 1) await zoomText(zoom);
    const main = page.getByRole("main").element();
    await settle(main);
    await expect.poll(pageWidth, { interval: 4 }).toBeLessThanOrEqual(width);
    if (width < 1000) expectNoHorizontalOverflow(main);
    expectReadable(main);
    const words = document.querySelector(
      'main [data-slot="tone-syllables"], main [data-slot="stage-row"]',
    );
    if (words === null) throw new Error("the page has no order");
    expect(boxOf(words).bottom).toBeLessThanOrEqual(
      boxOf(page.getByText(notEverything).element()).top,
    );
    expect(
      document.querySelector('main [data-slot="dish-picture"]:not([aria-hidden="true"])'),
    ).toBeNull();
  },
);

test("on a common phone the whole order card and Slower stand above the buttons", async () => {
  await mountApp("/food/pad-thai", { content });
  const slower = page.getByRole("button", { name: "Slower" });
  await expect.element(slower).toBeVisible();
  await settle(page.getByRole("main").element());
  const footer = document.querySelector('[data-slot="screen-footer"]');
  if (footer === null) throw new Error("the page has no buttons");
  expect(boxOf(slower.element()).bottom).toBeLessThanOrEqual(boxOf(footer).top);
  const card = document.querySelector('[data-slot="order-card"]');
  if (card === null) throw new Error("the page has no order");
  expect(boxOf(card).bottom).toBeLessThanOrEqual(boxOf(footer).top);
});

test.each([
  [320, 568, "pad-kra-pao"],
  [320, 568, "boat-noodles"],
  [320, 568, "tom-yum-noodles"],
  [320, 568, "pad-pak-boong"],
  [360, 640, "pad-kra-pao"],
  [375, 667, "pad-kra-pao"],
])(
  "at %i x %i the whole order of %s stands above the buttons, and Back works",
  async (width, height, slug) => {
    await page.viewport(width, height);
    const app = await mountApp(`/food/${slug}`, { content });
    await expect.element(page.getByText(notEverything)).toBeVisible();
    const order = document.querySelector('[data-slot="order-card"] p');
    const footer = document.querySelector('[data-slot="screen-footer"]');
    const strokes = [...document.querySelectorAll('main [data-slot="tone-syllables"] svg')];
    if (order === null || footer === null || strokes.length === 0) {
      throw new Error("the page has no order");
    }
    expect(boxOf(order).bottom).toBeLessThanOrEqual(boxOf(footer).top);
    const warning = boxOf(page.getByText(notEverything).element());
    expect(
      Math.max(...strokes.map((stroke) => boxOf(stroke).bottom)),
      "the warning stands under every line to say",
    ).toBeLessThanOrEqual(warning.top);
    expect(Math.max(...strokes.map((stroke) => boxOf(stroke).right))).toBeLessThanOrEqual(width);
    await page.getByRole("link", { name: "Back to Food", exact: true }).click();
    await expect.poll(app.address).toBe("/food");
  },
);

test.each([
  [360, 640],
  [375, 667],
  [390, 844],
])(
  "at %i x %i a guest sees who says which polite word, and can add the egg and take it back, without scrolling",
  async (width, height) => {
    await page.viewport(width, height);
    await mountApp("/food/pad-kra-pao");
    const egg = page.getByRole("button", { name: "Fried egg" });
    await expect.element(egg).toBeVisible();
    await settle(page.getByRole("main").element());
    const who = page.getByText(/^Men usually say/).first();
    const footer = document.querySelector('[data-slot="screen-footer"]');
    if (footer === null) throw new Error("the page has no buttons");
    expect(boxOf(egg.element()).bottom).toBeLessThanOrEqual(boxOf(footer).top);
    expect(boxOf(who.element()).bottom).toBeLessThan(boxOf(egg.element()).top);
    await egg.click();
    await expect.element(page.getByText("Add a fried egg, please.")).toBeVisible();
    await expect.poll(() => boxOf(egg.element()).bottom).toBeLessThanOrEqual(boxOf(footer).top);
  },
);

test.each([
  [195, 422],
  [260, 560],
  [360, 640],
])("at %i x %i a name in several rows stands under the Back arrow", async (width, height) => {
  await page.viewport(width, height);
  await mountApp("/food/tom-yum-noodles", { content });
  const name = page.getByRole("heading", { level: 1 });
  await expect.element(name).toBeVisible();
  const words = document.createRange();
  words.selectNodeContents(name.element());
  const back = page.getByRole("link", { name: "Back to Food", exact: true });
  expect(words.getBoundingClientRect().top).toBeGreaterThanOrEqual(boxOf(back.element()).bottom);
});

test("the lesson keeps the dish when a change is chosen", async () => {
  await mountApp("/food/pad-kra-pao");
  await expect.poll(lessonLines).toBe(1);
  await page.getByRole("button", { name: "Fried egg" }).click();
  await expect.poll(lessonLines).toBe(2);
});

test.each([
  [320, 568],
  [390, 844],
  [1280, 720],
  [1280, 800],
])(
  "at %i x %i the note stands over the order, and is not for the vendor",
  async (width, height) => {
    await page.viewport(width, height);
    const note = "A fried egg is usually not included, so ask for one and pay a little more.";
    const dishes = (await frozenCatalog.listDishes()).map((dish) => ({ ...dish, note }));
    const noted = {
      ...content,
      listDishes: async () => dishes,
      getDish: async (slug: string) => dishes.find((dish) => dish.slug === slug),
    };
    await mountApp("/food/pad-kra-pao", { content: noted });
    await expect.element(page.getByRole("main").getByText(note, { exact: false })).toBeVisible();
    const words = document.querySelector(
      'main [data-slot="tone-syllables"], main [data-slot="stage-row"]',
    );
    if (words === null) throw new Error("the page has no order");
    const noteLine = page.getByText(note, { exact: false }).element();
    expect(boxOf(noteLine).bottom).toBeLessThanOrEqual(boxOf(words).top);
    await page.getByRole("button", { name: "Show the vendor" }).first().click();
    await expect.element(page.getByRole("dialog")).toBeVisible();
    await expect
      .element(page.getByRole("dialog").getByText(note, { exact: false }))
      .not.toBeInTheDocument();
  },
);
