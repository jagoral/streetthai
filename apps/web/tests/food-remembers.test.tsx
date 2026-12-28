import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { changeNote } from "../src/features/food/change-note.ts";
import { changesWith } from "../src/features/food/more-of-meat.ts";
import { notEverything } from "../src/features/food/dish-words.ts";
import { foodMemoryKey } from "../src/features/food/food-text.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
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

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i a wish for every dish is chosen on Food, comes into each dish that has the sentence, and goes from there",
  async (width, height) => {
    await page.viewport(width, height);
    const { audio } = await mountApp("/food", { content });
    await expect.element(page.getByText("Something you want in every dish?")).toBeVisible();
    await everyDish("Less oil");
    await expect.element(everywhereLine("less oil in 6 dishes")).toBeVisible();
    expect(cardOf("khao-pad")).toContain("You ask for: less oil");
    expect(cardOf("khao-man-gai")).not.toContain("You ask for");

    await dish("Khao pad").click();
    await expect.element(wish("Less oil")).toHaveAttribute("aria-pressed", "true");
    await expect.element(page.getByRole("button", { name: /^Play: A bit less oil/ })).toBeVisible();
    await expect.element(page.getByText("Less oil: your wish for every dish.")).toBeVisible();
    await wish("Less oil").click();
    await expect.element(page.getByText("Less oil: off for this dish only.")).toBeVisible();
    await backToFood();
    expect(cardOf("khao-pad")).not.toContain("You ask for");
    expect(cardOf("pad-see-ew")).toContain("You ask for: less oil");

    await everyDish("Less oil");
    await expect.element(page.getByText("Something you want in every dish?")).toBeVisible();
    expect(cardOf("pad-see-ew")).not.toContain("You ask for");
    expect(audio.started).toEqual([]);
  },
);

test("what somebody asked for in every dish before is there on Food and in its dishes", async () => {
  const kept = "less-spicy less-oil pad-kra-pao:fried-egg,~less-oil";
  await mountApp("/food", { content, local: new Map([[foodMemoryKey, kept]]) });
  await expect.element(everywhereLine("less spicy in 9 dishes, less oil in 6")).toBeVisible();
  expect(cardOf("pad-kra-pao")).toContain("You ask for: fried egg, less oil");
  expect(cardOf("som-tam")).toContain("You ask for: less spicy");
});

test.each([
  [320, 568],
  [390, 844],
  [1024, 768],
  [1280, 720],
])("at %i x %i a dish says in sight that it has no sentence for a wish", async (width, height) => {
  await page.viewport(width, height);
  const local = new Map([[foodMemoryKey, "less-oil"]]);
  const { router } = await mountApp("/food/khao-man-gai", { content, local });
  const one = page.getByText("There is no Thai sentence for less oil here.");
  await expect.element(one).toBeInViewport({ ratio: 1 });
  expect(Number(getComputedStyle(one.element()).fontWeight)).toBeGreaterThanOrEqual(600);
  const foot = document.querySelector('[data-slot="screen-footer"]');
  const lowest = foot?.getBoundingClientRect().top ?? height;
  expect(one.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(lowest);
  await router.navigate({ to: "/food/$slug", params: { slug: "thai-iced-tea" } });
  await expect.element(page.getByRole("heading", { level: 1, name: /tea/i })).toBeVisible();
  await expect.element(page.getByText(/There is no Thai sentence/)).not.toBeInTheDocument();
});

test("Food names the dishes that get a wish, and no longer one where it was taken out", async () => {
  const local = new Map([[foodMemoryKey, "less-oil"]]);
  await openDish("Khao pad", local);
  await wish("Less oil").click();
  await backToFood();
  await page.getByRole("button", { name: "Change the wishes for every dish" }).click();
  await expect
    .poll(() => document.querySelector('[data-slot="wish-dishes"]')?.textContent)
    .toBe("Less oil: Pad kra pao, Pad Thai, Pad see ew, Pad pak boong, Kana moo krob");
});

test("a wish that was chosen by hand stays when it is no longer asked for in every dish", async () => {
  await openDish("Pad kra pao");
  await wish("Less oil").click();
  await backToFood();
  for (const isThere of [true, false]) {
    await everyDish("Less oil");
    expect(cardOf("pad-kra-pao")).toContain("You ask for: less oil");
    expect(cardOf("pad-see-ew").includes("You ask for")).toBe(isThere);
  }
});

test.each([
  [320, 568, 1.3],
  [390, 844, 1],
  [1024, 768, 1],
  [1280, 800, 1],
])(
  "at %i x %i with text times %f Food offers six wishes for every dish, and none that sounds like a diet",
  async (width, height, text) => {
    await page.viewport(width, height);
    if (text !== 1) growText(text);
    await mountApp("/food", { content });
    const opens = page.getByRole("button", { name: "Choose the wishes for every dish" });
    await expect.element(opens).toHaveAttribute("aria-expanded", "false");
    await opens.click();
    const wishes = page.getByRole("group", { name: "Ask for it in every dish" });
    expect(
      wishes
        .getByRole("button")
        .elements()
        .map((one) => one.textContent),
    ).toEqual([
      "Less spicy",
      "Less oil",
      "Lots of vegetables",
      "Less rice",
      "Fewer noodles",
      "Less sweet",
    ]);
    for (const one of wishes.getByRole("button").elements()) await userEvent.click(one);
    const place = page.getByRole("main").element().querySelector('[data-slot="every-dish-wishes"]');
    if (place === null) throw new Error("Food has no place for the wishes");
    await settle(place);
    expectNoHorizontalOverflow(place);
    expectReadable(place);
    expectTargets(place);
  },
);

test("a dish keeps its order when the app loads again, and no line of it is new", async () => {
  const local = new Map<string, string>();
  const first = await openDish("Pad kra pao", local);
  await wish("Fried egg").click();
  await wish("More meat").click();
  await expect.element(newLineHint()).toBeInTheDocument();
  await first.close();
  await mountApp("/food/pad-kra-pao", { content, local });
  for (const name of ["Fried egg", "More meat"])
    await expect.element(wish(name)).toHaveAttribute("aria-pressed", "true");
  await expect.element(wish("Less oil")).toHaveAttribute("aria-pressed", "false");
  await expect.element(newLineHint()).not.toBeInTheDocument();
});

test.each([
  [320, 568],
  [640, 400],
])("at %i x %i nothing covers what the keyboard reaches on a dish", async (width, height) => {
  await page.viewport(width, height);
  await openDish("Pad kra pao");
  await wish("Less spicy").click();
  await expect.element(page.getByRole("button", { name: /^Show the new line/ })).toBeVisible();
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
});

test("in a low window every wish is in sight beside the order, also after three of them", async () => {
  await page.viewport(640, 400);
  await openDish("Pad kra pao");
  const wishes = page.getByRole("group", { name: "Change your order" }).getByRole("button");
  await expect.element(wishes.last()).toBeInViewport({ ratio: 1 });
  for (const name of ["Less spicy", "Less oil", "Less rice"]) await wish(name).click();
  await expect.element(wishes.last()).toBeInViewport({ ratio: 1 });
});

test("less spicy that was chosen by hand comes back too, and only once", async () => {
  await openDish("Som tam");
  await wish("Less spicy").click();
  await wish("No chili").click();
  await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
  await wish("No chili").click();
  await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "true");
  await wish("Less spicy").click();
  for (const name of ["Less spicy", "No chili"])
    await expect.element(wish(name)).toHaveAttribute("aria-pressed", "false");
});

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i what the buttons do is only for somebody who has never used them, and what stays is always said",
  async (width, height) => {
    await page.viewport(width, height);
    await openDish("Pad kra pao");
    const what = page.getByText("Each button adds a Thai sentence.");
    const stays = page.getByText("Kept for this dish.");
    await expect.element(what).toBeVisible();
    await wish("Less spicy").click();
    await expect.element(stays).toBeVisible();
    await backToFood();
    await dish("Khao pad").click();
    await wish("Less oil").click();
    await expect.element(wish("Less oil")).toHaveAttribute("aria-pressed", "true");
    await expect.element(what).not.toBeInTheDocument();
    await expect.element(stays).toBeVisible();
  },
);

test("a wish that was taken out of one dish stays out after another one was tried there", async () => {
  await mountApp("/food", { content });
  await everyDish("Less spicy");
  await dish("Som tam").click();
  await wish("Less spicy").click();
  await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
  for (const isOn of ["true", "false"]) {
    await wish("No chili").click();
    await expect.element(wish("No chili")).toHaveAttribute("aria-pressed", isOn);
    await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
  }
});

test("less spicy comes back after no chili was tried", async () => {
  await mountApp("/food", { content });
  await everyDish("Less spicy");
  await dish("Som tam").click();
  await wish("No chili").click();
  await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
  await wish("No chili").click();
  await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "true");
});

test.each([
  [1280, 720],
  [1280, 800],
  [1440, 900],
])("at %i x %i no button moves when wishes are chosen", async (width, height) => {
  await page.viewport(width, height);
  await openDish("Pad kra pao");
  const group = page.getByRole("group", { name: "Change your order" }).element();
  await settle(page.getByRole("main").element());
  const { top } = group.getBoundingClientRect();
  for (const name of ["Less spicy", "Less oil", "Less rice"]) {
    await wish(name).click();
    await settle(page.getByRole("main").element());
    expect(group.getBoundingClientRect().top).toBe(top);
  }
});

test.each([
  [320, 640, "Pad kra pao", ["Fried egg", "Less spicy", "Less oil", "Less rice"]],
  [390, 844, "Pad kra pao", ["Fried egg", "Less spicy", "Less oil", "Less rice"]],
  [640, 400, "Pad kra pao", ["Fried egg", "Less spicy", "Less oil", "Less rice"]],
  [1024, 768, "Pad see ew", ["Lots of vegetables", "Less oil", "Fewer noodles"]],
] as const)(
  "at %i x %i the wishes of %s stay under the finger",
  async (width, height, name, all) => {
    await page.viewport(width, height);
    await openDish(name);
    const main = page.getByRole("main").element();
    const group = page.getByRole("group", { name: "Change your order" }).element();
    await settle(main);
    const place = () => group.getBoundingClientRect().top + window.scrollY;
    const before = place();
    for (const one of all) {
      await wish(one).click();
      await settle(main);
      expect(place()).toBeCloseTo(before, 0);
    }
  },
);

test.each([
  [1280, 720],
  [1440, 900],
])(
  "at %i x %i nothing lies over Learn to say it, on any dish with any number of wishes",
  async (width, height) => {
    await page.viewport(width, height);
    const { dishes } = await todaysCatalog.loadLists();
    const { router } = await mountApp("/food", { content });
    const link = page.getByRole("button", { name: "Learn to say it" });
    const covered: string[] = [];
    let states = 0;
    for (const { slug, name } of dishes) {
      await router.navigate({ to: "/food/$slug", params: { slug } });
      await expect.element(page.getByRole("heading", { name, level: 1 })).toBeVisible();
      const wishes = document.querySelectorAll<HTMLElement>(
        '[aria-label="Change your order"] button',
      );
      for (let count = 0; count <= wishes.length; count += 1) {
        if (count > 0) wishes[count - 1]?.click();
        await expect
          .poll(() => document.querySelectorAll('[data-slot="order-line"]').length)
          .toBeGreaterThan(0);
        await settle(page.getByRole("main").element());
        const element = link.element();
        element.scrollIntoView({ block: "nearest" });
        const box = element.getBoundingClientRect();
        for (const part of [0.03, 0.5, 0.97]) {
          const hit = document.elementFromPoint(
            box.left + box.width * part,
            box.top + box.height / 2,
          );
          if (hit !== element) covered.push(`${slug}, ${count} wishes, at ${part}`);
        }
        states += 1;
      }
    }
    expect(states).toBeGreaterThan(60);
    expect(covered).toEqual([]);
  },
);

test("more of the meat follows the meat that is ordered, and says that it costs more", async () => {
  await openDish("Pad kra pao");
  await wish("More meat").click();
  await expect
    .element(page.getByRole("button", { name: "Play: More minced pork, please." }))
    .toBeInTheDocument();
  await expect.element(page.getByText("It costs a little more.")).toBeInTheDocument();
  await page.getByRole("button", { name: "Change minced pork", exact: true }).click();
  await page
    .getByRole("list", { name: "Choose the meat" })
    .getByRole("button", { name: /Chicken$/ })
    .click();
  await expect
    .element(page.getByRole("button", { name: "Play: More chicken, please." }))
    .toBeInTheDocument();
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

test.each([
  [320, 568, 1],
  [390, 844, 2],
  [1024, 768, 1],
  [1280, 660, 1],
])("at %i x %i and zoom %i the wishes and the new line fit", async (width, height, zoom) => {
  await page.viewport(width, height);
  await openDish("Pad kra pao");
  if (zoom > 1) await zoomText(zoom);
  for (const name of ["Less oil", "More meat", "Less rice"]) await wish(name).click();
  const main = page.getByRole("main").element();
  await settle(main);
  const group = page.getByRole("group", { name: "Change your order" }).element();
  expectNoHorizontalOverflow(group);
  expectReadable(group);
  for (const button of group.querySelectorAll("button"))
    expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(document.documentElement.scrollWidth).toBe(width);
});

test.each([
  [1024, 768],
  [1280, 660],
  [1440, 900],
  [1920, 1080],
])(
  "at %i x %i the vendor sees every sentence of the longest order at once",
  async (width, height) => {
    await page.viewport(width, height);
    await openDish("Pad kra pao");
    const group = page.getByRole("group", { name: "Change your order" });
    for (const button of group.getByRole("button").elements()) await userEvent.click(button);
    await page.getByRole("button", { name: /Show the vendor$/ }).click();
    const vendor = page.getByRole("dialog");
    await expect.element(vendor.getByText(notEverything)).toBeInViewport({ ratio: 1 });
    const popup = vendor.element();
    expect(popup.querySelectorAll('[lang="th"] > span')).toHaveLength(6);
    expect(popup.scrollHeight).toBeLessThanOrEqual(popup.clientHeight);
  },
);

test.each([
  [360, 740],
  [390, 844],
])("at %i x %i the wishes of every dish stand in two rows at most", async (width, height) => {
  await page.viewport(width, height);
  const { dishes } = await todaysCatalog.loadLists();
  const { router } = await mountApp("/food", { content });
  const rows: Record<string, number> = {};
  for (const { slug, name } of dishes) {
    if ((await todaysCatalog.getOrderChanges(slug)).length === 0) continue;
    await router.navigate({ to: "/food/$slug", params: { slug } });
    await expect.element(page.getByRole("heading", { name, level: 1 })).toBeVisible();
    const wishes = page.getByRole("group", { name: "Change your order" }).getByRole("button");
    rows[slug] = new Set(wishes.elements().map((one) => one.getBoundingClientRect().top)).size;
  }
  expect(Object.keys(rows).length).toBeGreaterThan(15);
  expect(Object.entries(rows).filter(([, count]) => count > 2)).toEqual([]);
});

test("on a laptop the line of a new wish comes into sight", async () => {
  await page.viewport(1280, 720);
  await openDish("Pad kra pao");
  for (const name of ["Less oil", "More meat", "Less rice"]) await wish(name).click();
  await expect
    .element(page.getByRole("button", { name: "Play: A bit less rice, please." }))
    .toBeInViewport({ ratio: 1 });
});

async function openDish(name: string, local?: Map<string, string>) {
  const app = await mountApp("/food", { content, ...(local !== undefined && { local }) });
  await dish(name).click();
  await expect.element(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  return app;
}

async function backToFood(): Promise<void> {
  await page.getByRole("link", { name: "Back to Food" }).click();
  await expect.element(page.getByRole("heading", { name: "Food", level: 1 })).toBeVisible();
}

function newLineHint() {
  return page.getByRole("button", { name: /^Show the new line/ });
}

function dish(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function wish(name: string) {
  return page
    .getByRole("group", { name: "Change your order" })
    .getByRole("button", { name, exact: true });
}

function everywhereLine(wishes: string) {
  return page.getByText(`You ask for: ${wishes}`, { exact: true });
}

/** Asks for a wish in every dish, or no longer, on Food. */
async function everyDish(name: string): Promise<void> {
  const place = page.getByRole("button", { name: /the wishes for every dish$/ });
  await place.click();
  await page
    .getByRole("group", { name: "Ask for it in every dish" })
    .getByRole("button", { name, exact: true })
    .click();
  await place.click();
}

function taste(name: string) {
  return page
    .getByRole("group", { name: "Choose by taste" })
    .getByRole("button", { name, exact: true });
}

function cardOf(slug: string): string {
  return document.querySelector(`a[data-dish="${slug}"]`)?.textContent ?? "";
}

test.each([
  [320, 568, 1],
  [360, 740, 1],
  [390, 664, 1],
  [390, 844, 1],
  [390, 844, 1.3],
])(
  "at %i x %i with text times %f the note of every wish is in sight as soon as it is chosen",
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
        await wish(change.name).click();
        await expect
          .poll(() => isNoteInSight(note), { message: `${slug}: ${change.name}` })
          .toBe(true);
        await router.navigate({ to: "/food" });
      }
    }
    expect(notes).toBeGreaterThan(2);
  },
);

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
