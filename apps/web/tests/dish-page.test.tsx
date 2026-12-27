import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { inMenuOrder } from "../src/features/food/dish-groups.ts";
import { notEverything } from "../src/features/food/dish-words.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog, worstCaseDish } from "./dish-content.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  settle,
} from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";
import { manySetsCatalog } from "./word-set-library.ts";

const content = {
  ...manySetsCatalog,
  getDish: frozenCatalog.getDish,
  listDishes: frozenCatalog.listDishes,
  getOrderChanges: frozenCatalog.getOrderChanges,
};

const today = {
  ...content,
  getDish: todaysCatalog.getDish,
  listDishes: todaysCatalog.listDishes,
  getOrderChanges: todaysCatalog.getOrderChanges,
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
    const vendor = page.getByRole("dialog");
    await expect.element(vendor.getByText(notEverything)).toBeVisible();
    await expect
      .element(vendor.getByText(width < 1000 ? "Khao soi" : dish.description))
      .toBeVisible();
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
  page
    .getByRole("region", { name: "Learn to say it" })
    .getByRole("button", { name: /^Play: / })
    .elements()
    .map((play) => play.getAttribute("aria-label"));
const pageWidth = () => document.documentElement.scrollWidth;
const moreBelow = () =>
  document.querySelector('[role="dialog"] [data-slot="more-below"]')?.textContent;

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
      'main [data-slot="lesson-line"], main [data-slot="stage-row"]',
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

test.each([360, 390, 430])(
  "at %i px each button under the dish says its words on one line",
  async (width) => {
    await page.viewport(width, 740);
    await mountApp("/food/pad-kra-pao", { content: today });
    await expect.element(page.getByRole("button", { name: "Say it yourself" })).toBeVisible();
    const rows = ["Show the vendor", "Say it yourself"].map((name) => {
      const words = document.createRange();
      words.selectNodeContents(page.getByRole("button", { name }).element());
      const tops = [...words.getClientRects()]
        .filter(({ width: wide }) => wide > 0)
        .map(({ top, height }) => Math.round(top + height / 2));
      return { name, spread: Math.max(...tops) - Math.min(...tops) };
    });
    expect(rows.filter(({ spread }) => spread > 8)).toEqual([]);
  },
);

test.each([
  [360, 640, "the warning", ""],
  [320, 400, "the order", "More of your order below"],
])(
  "at %i x %i the screen for the vendor shows that more of %s is below",
  async (width, height, _part, words) => {
    await page.viewport(width, height);
    await mountApp("/food/pad-kra-pao", { content: today });
    const extras = page.getByRole("group", { name: "Change your order" }).getByRole("button");
    await expect.element(extras.first()).toBeVisible();
    for (const extra of extras.elements()) await userEvent.click(extra);
    await page.getByRole("button", { name: "Show the vendor" }).click();
    await expect.poll(moreBelow).toBe(words);
  },
);

test("the polite word stands in the middle of its frame in the lesson and for the vendor", async () => {
  await mountApp("/food/pad-kra-pao", { content: today });
  await expect.poll(offCentre).toEqual([0]);
  await page.getByRole("button", { name: "Show the vendor" }).click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await expect.poll(offCentre).toEqual([0]);
});

test.each(["pad-thai", "sticky-rice"])(
  "on a common phone the lesson of %s begins above the buttons, and its way in goes once it is there",
  async (slug) => {
    await mountApp(`/food/${slug}`, { content });
    const slower = page.getByRole("button", { name: "Slower" });
    await expect.element(slower).toBeVisible();
    await settle(page.getByRole("main").element());
    expect(boxOf(slower.element()).bottom).toBeLessThanOrEqual(boxOf(footerOfPage()).top);
    const wayIn = page.getByRole("button", { name: "Say it yourself" });
    await wayIn.click();
    await expect.element(page.getByRole("heading", { name: "Learn to say it" })).toHaveFocus();
    await expect.element(wayIn).not.toBeInTheDocument();
    window.scrollTo({ top: 0, behavior: "instant" });
    await expect.element(wayIn).toBeVisible();
  },
);

test.each([
  [320, 568, "pad-kra-pao"],
  [320, 568, "boat-noodles"],
  [320, 568, "tom-yum-noodles"],
  [320, 568, "pad-pak-boong"],
  [360, 640, "pad-kra-pao"],
  [375, 667, "pad-kra-pao"],
])(
  "at %i x %i the warning of %s stands under every line to say, also with every extra, and Back works",
  async (width, height, slug) => {
    await page.viewport(width, height);
    const app = await mountApp(`/food/${slug}`, { content: today });
    const warning = page.getByText(notEverything);
    await expect.element(warning).toBeVisible();
    const extras = page.getByRole("group", { name: "Change your order" }).getByRole("button");
    for (const extra of extras.elements()) await userEvent.click(extra);
    await settle(page.getByRole("main").element());
    const lines = [...document.querySelectorAll('main [data-slot="lesson-line"]')];
    expect(lines).toHaveLength(1 + extras.elements().length);
    expect(Math.max(...lines.map((line) => boxOf(line).bottom))).toBeLessThanOrEqual(
      boxOf(warning.element()).top,
    );
    expectNoHorizontalOverflow(page.getByRole("main").element());
    await page.getByRole("link", { name: "Back to Food", exact: true }).click();
    await expect.poll(app.address).toBe("/food");
  },
);

test.each([
  [360, 640],
  [375, 667],
  [390, 844],
])(
  "at %i x %i a guest sees both polite words, and can add the egg and take it back, without scrolling",
  async (width, height) => {
    await page.viewport(width, height);
    await mountApp("/food/pad-kra-pao");
    const egg = page.getByRole("button", { name: "Fried egg" });
    await expect.element(egg).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    const place = boxOf(egg.element());
    const polite = page.getByRole("group", { name: "Your polite word" });
    expect(boxOf(polite.element()).top).toBeGreaterThanOrEqual(0);
    expect(boxOf(polite.element()).bottom).toBeLessThan(place.top);
    expect(place.bottom).toBeLessThanOrEqual(boxOf(footerOfPage()).top);
    await egg.click();
    await expect.element(added()).toHaveTextContent("fried egg");
    await settle(main);
    expect(boxOf(egg.element()), "the button stays under the finger").toEqual(place);
    await egg.click();
    await expect.element(added()).toHaveTextContent("");
  },
);

test.each([
  [195, 422, 1],
  [260, 560, 1],
  [320, 568, 1],
  [360, 640, 1],
  [360, 740, 2],
  [390, 844, 2],
])(
  "at %i x %i and zoom %i a long name with two extras runs into neither Back nor the switch",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    await mountApp("/food/tom-yum-noodles", { content: today });
    if (zoom > 1) await zoomText(zoom);
    const extras = page.getByRole("group", { name: "Change your order" }).getByRole("button");
    await expect.element(extras.first()).toBeInTheDocument();
    for (const extra of extras.elements()) await userEvent.click(extra);
    const main = page.getByRole("main").element();
    await settle(main);
    expect(added().element().textContent).toContain(",");
    const back = page.getByRole("link", { name: "Back to Food", exact: true });
    const polite = page.getByRole("group", { name: "Your polite word" });
    const name = page.getByRole("heading", { level: 1 });
    expectNoOverlap([back.element(), polite.element(), name.element(), added().element()]);
    expectNoHorizontalOverflow(main);
  },
);

test("the lesson has the order and every extra, and what was chosen comes right after the order", async () => {
  await mountApp("/food/pad-kra-pao", { content: today });
  const [order, egg, mild] = [
    "Play: Pad kra pao, one plate",
    "Play: Add a fried egg, please.",
    "Play: A bit less spicy, please.",
  ];
  await expect.poll(lessonLines).toEqual([order, egg, mild]);
  await page.getByRole("button", { name: "Less spicy" }).click();
  await expect.poll(lessonLines).toEqual([order, mild, egg]);
});

test.each([
  ["khao-man-gai", "The spicy sauce usually comes in its own bowl."],
  ["gai-yang", "The spicy sauce usually comes in its own bowl."],
  ["gai-yang", "For a lighter meal, leave the skin."],
  ["green-curry", "For a lighter meal, leave some of the sauce"],
])("the page of %s says: %s", async (slug, sentence) => {
  await mountApp(`/food/${slug}`, { content });
  await expect.element(page.getByText(sentence, { exact: false })).toBeInTheDocument();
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
      'main [data-slot="lesson-line"], main [data-slot="stage-row"]',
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

function added() {
  return page.elementLocator(slotOf("added"));
}

function footerOfPage(): Element {
  return slotOf("screen-footer");
}

function slotOf(name: string): Element {
  const element = document.querySelector(`main [data-slot="${name}"]`);
  if (element === null) throw new Error(`the page has no ${name}`);
  return element;
}

/** How far each switch for the polite word stands from the middle of its frame, in px. */
function offCentre(): readonly number[] {
  return page
    .getByRole("group", { name: "Who says which polite word" })
    .elements()
    .map((frame) => {
      const word = frame.querySelector("button");
      if (word === null) throw new Error("the frame has no word");
      const [outside, inside] = [boxOf(frame), boxOf(word)];
      return Math.round(inside.top - outside.top - (outside.bottom - inside.bottom));
    });
}
