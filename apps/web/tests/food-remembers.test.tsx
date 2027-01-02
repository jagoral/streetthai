import { afterEach, expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import { changeNote } from "../src/features/food/change-note.ts";
import { changesWith } from "../src/features/food/more-of-meat.ts";
import { notEverything } from "../src/features/food/dish-words.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  framesPassed,
  pressButton,
  settle,
} from "./screen-checks.ts";
import { shortOrdersOf } from "./short-orders.ts";
import { growText, resetText, resetZoom, zoomText } from "./zoom-text.ts";

useAppPage("food-remembers-test", [390, 844]);

afterEach(resetZoom);
afterEach(resetText);

const content = {
  ...frozenCatalog,
  listDishes: todaysCatalog.listDishes,
  getDish: todaysCatalog.getDish,
  getOrderChanges: todaysCatalog.getOrderChanges,
  getShortOrders: async (slug: string) => shortOrdersOf(slug),
};

test("what was chosen in one dish stands under it on Food, and in no other dish, and only the first dish says what the buttons do", async () => {
  const { audio } = await mountApp("/food", { content });
  await dish("Pad kra pao").click();
  await expect.element(whatButtonsDo()).toBeVisible();
  await wish("Less oil").click();
  await expect.element(whatStays()).toBeVisible();
  await page.getByRole("link", { name: "Back to Dishes" }).click();
  await expect.element(page.getByRole("heading", { name: "Dishes", level: 1 })).toBeVisible();
  expect(cardOf("pad-kra-pao")).toContain("You ask for: less oil");
  expect(cardOf("khao-pad")).not.toContain("You ask for");
  await pressButton(dish("Khao pad"));
  await expect.element(page.getByRole("heading", { name: "Khao pad", level: 1 })).toBeVisible();
  await expect.element(wish("Less oil")).toHaveAttribute("aria-pressed", "false");
  await expect.element(whatButtonsDo()).not.toBeInTheDocument();
  await pressButton(wish("Less oil"));
  await expect.element(wish("Less oil")).toHaveAttribute("aria-pressed", "true");
  await expect.element(whatButtonsDo()).not.toBeInTheDocument();
  await expect.element(whatStays()).toBeVisible();
  expect(audio.started).toEqual([]);
});

test("a dish keeps its order when the app loads again, no line of it is new, and more of the meat follows the meat", async () => {
  const local = new Map<string, string>();
  const first = await openDish("pad-kra-pao", local);
  for (const name of ["Fried egg", "More meat"]) await pressButton(wish(name));
  await expect.element(wish("More meat")).toHaveAttribute("aria-pressed", "true");
  await expect.element(newLineHint()).toBeInTheDocument();
  await first.close();
  await openDish("pad-kra-pao", local);
  for (const name of ["Fried egg", "More meat"])
    await expect.element(wish(name)).toHaveAttribute("aria-pressed", "true");
  await expect.element(wish("Less oil")).toHaveAttribute("aria-pressed", "false");
  await framesPassed();
  await expect.element(newLineHint()).not.toBeInTheDocument();
  await expect.element(lineOf("More minced pork, please.")).toBeInTheDocument();
  await expect.element(page.getByText("It costs a little more.")).toBeInTheDocument();
  await page.getByRole("button", { name: "Change minced pork", exact: true }).click();
  await page
    .getByRole("list", { name: "Choose the meat" })
    .getByRole("button", { name: /Chicken$/ })
    .click();
  await expect.element(lineOf("More chicken, please.")).toBeInTheDocument();
  await expect.element(wish("More meat")).toHaveAttribute("aria-pressed", "true");
});

test("the taste buttons are left as they were pressed", async () => {
  const local = new Map<string, string>();
  const first = await mountApp("/food", { content, local });
  await taste("Not spicy").click();
  await expect.element(page.getByRole("heading", { name: "Not spicy: 16 dishes" })).toBeVisible();
  await first.close();
  await mountApp("/food", { content, local });
  await expect.element(taste("Not spicy")).toHaveAttribute("aria-pressed", "true");
  await expect.element(page.getByRole("heading", { name: "Not spicy: 16 dishes" })).toBeVisible();
  await page.getByRole("button", { name: "Show all dishes" }).click();
  await expect.element(taste("Not spicy")).toHaveAttribute("aria-pressed", "false");
});

test("in a low window every wish is in sight beside the order, and nothing covers what the keyboard reaches", async () => {
  await page.viewport(640, 400);
  await openDish("pad-kra-pao");
  await expect.element(wishes().last()).toBeInViewport({ ratio: 1 });
  for (const name of ["Less spicy", "Less oil", "Less rice"]) await pressButton(wish(name));
  await expect.element(wishes().last()).toBeInViewport({ ratio: 1 });
  await expectNothingCoveredByTab(wish("Less rice"));
});

test("on a small phone nothing covers what the keyboard reaches", async () => {
  await page.viewport(320, 568);
  await openDish("pad-kra-pao");
  for (const name of ["Less spicy", "Less oil", "Less rice", "Fried egg"])
    await pressButton(wish(name));
  await expect.element(wish("Fried egg")).toHaveAttribute("aria-pressed", "true");
  await expectNothingCoveredByTab(wish("Fried egg"));
});

/** Goes from a wish that has just brought a new line to the end of the page with Tab. */
async function expectNothingCoveredByTab(from: Locator): Promise<void> {
  await expect.element(newLineHint()).toBeVisible();
  await expect.element(from).toHaveFocus();
  const last = page.getByRole("button", { name: "Show the vendor" }).element();
  const covered: string[] = [];
  let reached = 0;
  while (document.activeElement !== last && reached < 20) {
    await userEvent.keyboard("{Tab}");
    reached += 1;
    const focus = document.activeElement;
    if (focus === null || focus.closest('[data-slot="screen-footer"]') !== null) continue;
    const { bottom, left, right } = focus.getBoundingClientRect();
    const isUnder = ["screen-footer", "new-line-below"].some((name) => {
      const over = document.querySelector(`[data-slot="${name}"]`);
      if (over?.checkVisibility() !== true) return false;
      const box = over.getBoundingClientRect();
      return bottom > box.top && left < box.right && right > box.left;
    });
    if (isUnder) covered.push(focus.getAttribute("aria-label") ?? focus.textContent);
  }
  expect(document.activeElement).toBe(last);
  expect(covered).toEqual([]);
}

test.each([
  [
    "comes back after no chili was tried, but only once",
    [
      ["Less spicy", ["Less spicy"]],
      ["No chili", ["No chili"]],
      ["No chili", ["Less spicy"]],
      ["Less spicy", []],
    ],
  ],
  [
    "stays out when it was taken out before no chili was tried",
    [
      ["Less spicy", ["Less spicy"]],
      ["Less spicy", []],
      ["No chili", ["No chili"]],
      ["No chili", []],
    ],
  ],
] as const)("less spicy %s", async (_, steps) => {
  await openDish("som-tam");
  for (const [name, asked] of steps) {
    await pressButton(wish(name));
    await expect.poll(chosenWishes).toEqual(asked);
  }
});

function chosenWishes(): readonly (string | null)[] {
  return wishes()
    .elements()
    .filter((one) => one.getAttribute("aria-pressed") === "true")
    .map(({ textContent }) => textContent);
}

const fourWishes = ["Fried egg", "Less spicy", "Less oil", "Less rice"];

test.each([
  [320, 640],
  [390, 844],
  [640, 400],
])("on a phone of %i x %i the wishes stay under the finger", async (width, height) => {
  await page.viewport(width, height);
  await openDish("pad-kra-pao");
  expect(await movedBy(fourWishes, onThePage)).toEqual([]);
});

test.each([
  [320, 568, 1],
  [390, 844, 2],
])("on a phone of %i x %i and zoom %i the wishes fit with their new lines", async (...size) => {
  const [width, height, zoom] = size;
  await page.viewport(width, height);
  await openDish("pad-kra-pao");
  for (const name of [...fourWishes, "More meat"]) await pressButton(wish(name));
  await expect.element(wish("More meat")).toHaveAttribute("aria-pressed", "true");
  if (zoom > 1) await zoomText(zoom);
  await expectWishesFit(width);
});

const laptopWishes = ["Less oil", "More meat", "Less rice"];

test("on a laptop no wish moves, and the line of each comes into sight", async () => {
  await page.viewport(1280, 720);
  await openDish("pad-kra-pao");
  await expect.element(whatButtonsDo()).toBeVisible();
  expect(await movedBy(laptopWishes, inTheWindow)).toEqual([]);
  await expect.element(lineOf("A bit less rice, please.")).toBeInViewport({ ratio: 1 });
  await expect.element(whatStays()).toBeVisible();
  await expect.element(whatButtonsDo()).not.toBeInTheDocument();
});

test.each([
  [1024, 768],
  [1280, 660],
])("on a laptop of %i x %i the wishes fit with their new lines", async (width, height) => {
  await page.viewport(width, height);
  await openDish("pad-kra-pao");
  for (const name of laptopWishes) await pressButton(wish(name));
  await expect.element(wish("Less rice")).toHaveAttribute("aria-pressed", "true");
  await expectWishesFit(width);
});

test.each([
  [1280, 800],
  [1440, 900],
])("on a laptop of %i x %i no wish moves in a longer order", async (width, height) => {
  await page.viewport(width, height);
  await openDish("pad-kra-pao");
  for (const name of laptopWishes) await pressButton(wish(name));
  expect(await movedBy(["Less spicy", "Less oil", "Less rice"], inTheWindow)).toEqual([]);
});

test.each([
  [1024, 768],
  [1280, 660],
  [1440, 900],
  [1920, 1080],
])("on a laptop of %i x %i the vendor sees the longest order at once", async (width, height) => {
  await page.viewport(width, height);
  await openDish("pad-kra-pao");
  for (const button of wishes().elements()) await pressButton(page.elementLocator(button));
  await page.getByRole("button", { name: /Show the vendor$/ }).click();
  const vendor = page.getByRole("dialog");
  await expect.element(vendor.getByText(notEverything)).toBeInViewport({ ratio: 1 });
  const popup = vendor.element();
  expect(popup.querySelectorAll('[lang="th"] > span')).toHaveLength(6);
  expect(popup.scrollHeight).toBeLessThanOrEqual(popup.clientHeight);
  await userEvent.keyboard("{Escape}");
  await expect.element(vendor).not.toBeInTheDocument();
});

test("in a narrow laptop window no wish moves on a dish with other wishes", async () => {
  await page.viewport(1024, 768);
  await openDish("pad-see-ew");
  await expect.element(wish("Lots of vegetables")).toBeVisible();
  expect(await movedBy(["Lots of vegetables", "Less oil", "Fewer noodles"], onThePage)).toEqual([]);
});

test.each([
  [1280, 720],
  [1440, 900],
])(
  "at %i x %i nothing lies over Learn to say it, on any dish with any number of wishes",
  async (width, height) => {
    await page.viewport(width, height);
    const { dishes } = await todaysCatalog.loadLists();
    const { router } = await mountApp("/food", { content });
    const covered: string[] = [];
    let states = 0;
    for (const { slug, name } of dishes) {
      await router.navigate({ to: "/food/$slug", params: { slug } });
      await expect.element(page.getByRole("heading", { name, level: 1 })).toBeVisible();
      const all = document.querySelectorAll<HTMLElement>('[aria-label="Change your order"] button');
      for (let count = 0; count <= all.length; count += 1) {
        if (count > 0) all[count - 1]?.click();
        await settle(page.getByRole("main").element());
        for (const part of coveredParts()) covered.push(`${slug}, ${count} wishes, ${part}`);
        states += 1;
      }
    }
    expect(states).toBeGreaterThan(60);
    expect(covered).toEqual([]);
  },
);

/** Where something lies over Learn to say it, once it is scrolled into sight. */
function coveredParts(): readonly string[] {
  const element = page.getByRole("button", { name: "Learn to say it" }).element();
  element.scrollIntoView({ block: "nearest" });
  const { left, width, top, height } = element.getBoundingClientRect();
  return [0.03, 0.5, 0.97].flatMap((part) =>
    document.elementFromPoint(left + width * part, top + height / 2) === element
      ? []
      : `at ${part}`,
  );
}

test.each([360, 390])(
  "on a phone of %i px the wishes of each dish stand in two rows at most",
  async (width) => {
    await page.viewport(width, 844);
    const { dishes } = await todaysCatalog.loadLists();
    const { router } = await mountApp("/food", { content });
    const rows: Record<string, number> = {};
    for (const { slug, name } of dishes) {
      if ((await todaysCatalog.getOrderChanges(slug)).length === 0) continue;
      await router.navigate({ to: "/food/$slug", params: { slug } });
      await expect.element(page.getByRole("heading", { name, level: 1 })).toBeVisible();
      const tops = wishes()
        .elements()
        .map((one) => one.getBoundingClientRect().top);
      rows[slug] = new Set(tops).size;
    }
    expect(Object.keys(rows).length).toBeGreaterThan(15);
    expect(Object.entries(rows).filter(([, count]) => count > 2)).toEqual([]);
  },
);

test.each([
  [320, 568, 1],
  [360, 740, 1],
  [390, 664, 1],
  [390, 844, 1],
  [390, 844, 1.3],
])(
  "on a phone of %i x %i with text at %f the note of every wish is in sight as soon as it is chosen",
  async (width, height, text) => {
    await page.viewport(width, height);
    if (text !== 1) growText(text);
    const { dishes } = await todaysCatalog.loadLists();
    const { router } = await mountApp("/food", { content });
    let notes = 0;
    for (const { slug, name } of dishes) {
      const changes = await todaysCatalog.getOrderChanges(slug);
      const meat = slug === "pad-kra-pao" ? "minced-pork" : undefined;
      for (const change of changesWith(changes, meat)) {
        const note = changeNote(slug, change.id);
        if (note === undefined) continue;
        notes += 1;
        await router.navigate({ to: "/food/$slug", params: { slug } });
        await expect.element(page.getByRole("heading", { name, level: 1 })).toBeVisible();
        window.scrollTo({ top: 0, behavior: "instant" });
        await pressButton(wish(change.name));
        await expect
          .poll(() => isNoteInSight(note), { interval: 4, message: `${slug}: ${change.name}` })
          .toBe(true);
        await pressButton(wish(change.name));
        await router.navigate({ to: "/food" });
      }
    }
    expect(notes).toBeGreaterThan(2);
  },
);

/** Presses each wish, and names those after which the wishes stood in another place. */
async function movedBy(names: readonly string[], place: () => number): Promise<readonly string[]> {
  const main = page.getByRole("main").element();
  await settle(main);
  const before = place();
  const moved: string[] = [];
  for (const name of names) {
    const wasOn = wish(name).element().getAttribute("aria-pressed") === "true";
    await pressButton(wish(name));
    await expect.element(wish(name)).toHaveAttribute("aria-pressed", String(!wasOn));
    await settle(main);
    if (Math.abs(place() - before) >= 0.5) moved.push(name);
  }
  return moved;
}

const inTheWindow = () => group().element().getBoundingClientRect().top;

const onThePage = () => inTheWindow() + window.scrollY;

async function expectWishesFit(width: number): Promise<void> {
  await settle(page.getByRole("main").element());
  const all = group().element();
  expectNoHorizontalOverflow(all);
  expectReadable(all);
  for (const button of all.querySelectorAll("button"))
    expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(document.documentElement.scrollWidth).toBe(width);
}

async function openDish(slug: string, local = new Map<string, string>()) {
  const app = await mountApp(`/food/${slug}`, { content, local });
  await expect.element(wishes().first()).toBeVisible();
  return app;
}

function group() {
  return page.getByRole("group", { name: "Change your order" });
}

function wishes() {
  return group().getByRole("button");
}

function whatButtonsDo() {
  return page.getByText("Each button adds a Thai sentence.");
}

function whatStays() {
  return page.getByText("Kept for this dish.");
}

function lineOf(meaning: string) {
  return page.getByRole("button", { name: `Play: ${meaning}` });
}

function newLineHint() {
  return page.getByRole("button", { name: /^Show the new line/ });
}

function dish(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function wish(name: string) {
  return group().getByRole("button", { name, exact: true });
}

function taste(name: string) {
  return page
    .getByRole("group", { name: "Choose by taste" })
    .getByRole("button", { name, exact: true });
}

function cardOf(slug: string): string {
  return document.querySelector(`a[data-dish="${slug}"]`)?.textContent ?? "";
}

/** Whether the whole text stands in the window with nothing over it. */
function isNoteInSight(note: string): boolean {
  const places = [...document.querySelectorAll('[data-slot="change-note"]')];
  return places.some((place) => {
    if (place.textContent !== note) return false;
    const { left, right, top, bottom } = place.getBoundingClientRect();
    return [top + 2, bottom - 2].every((y) => {
      const over = document.elementFromPoint((left + right) / 2, y);
      return over !== null && (place.contains(over) || over.contains(place));
    });
  });
}
