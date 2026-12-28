import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { changeNote } from "../src/features/food/change-note.ts";
import { changesWith } from "../src/features/food/more-of-meat.ts";
import { notEverything } from "../src/features/food/dish-words.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";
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
  "at %i x %i a wish is asked for in every dish only after a press on its tick, which also takes it back",
  async (width, height) => {
    await page.viewport(width, height);
    const { audio } = await openDish("Pad kra pao");
    await expect.element(page.getByRole("checkbox")).not.toBeInTheDocument();
    await wish("Less oil").click();
    await expect.element(everyDish("less oil")).not.toBeChecked();
    await everyDish("less oil").click();
    await expect.element(everyDish("less oil")).toBeChecked();

    await backToFood();
    await expect
      .element(
        page.getByText(
          "Where it fits, you ask for: less oil. To change it, open a dish that has it.",
        ),
      )
      .toBeVisible();
    expect(cardOf("khao-pad")).toContain("You ask for: less oil");
    expect(cardOf("khao-man-gai")).not.toContain("You ask for");

    await dish("Khao pad").click();
    await expect.element(wish("Less oil")).toHaveAttribute("aria-pressed", "true");
    await expect.element(page.getByRole("button", { name: /^Play: A bit less oil/ })).toBeVisible();
    await everyDish("less oil").click();
    await expect.element(everyDish("less oil")).not.toBeChecked();
    await expect.element(wish("Less oil")).toHaveAttribute("aria-pressed", "true");
    await backToFood();
    expect(cardOf("pad-see-ew")).not.toContain("You ask for");
    expect(audio.started).toEqual([]);
  },
);

test("two wishes have their tick boxes side by side, and each box stays when the other changes", async () => {
  const local = new Map<string, string>();
  const first = await openDish("Pad kra pao", local);
  await wish("Fried egg").click();
  await expect.element(page.getByText("Kept for next time. Tap a tick to undo it.")).toBeVisible();
  await expect.element(page.getByRole("checkbox")).not.toBeInTheDocument();
  await wish("Less spicy").click();
  await wish("Less oil").click();
  for (const name of ["less spicy", "less oil"]) await everyDish(name).click();
  await first.close();
  await mountApp("/food/pad-kra-pao", { content, local });
  for (const name of ["less spicy", "less oil"])
    await expect.element(everyDish(name)).toBeChecked();
  await everyDish("less spicy").click();
  await everyDish("less oil").click();
  for (const name of ["less spicy", "less oil"])
    await expect.element(everyDish(name)).not.toBeChecked();
});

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

test("a dish says why a wish for every dish is not in its order", async () => {
  await openDish("Pad kra pao");
  await wish("Less spicy").click();
  await everyDish("less spicy").click();
  await expect.element(everyDish("less spicy")).toBeChecked();
  await wish("Less spicy").click();
  await expect.element(page.getByText("Less spicy in every other dish")).toBeVisible();
  await expect.element(everyDish("less spicy", "other ")).toBeChecked();
  await backToFood();
  await dish("Green curry").click();
  await expect
    .element(
      page.getByText(
        "Not in this order: less spicy. You ask for it in every dish where a sentence fits.",
      ),
    )
    .toBeVisible();
  await expect.element(page.getByText(notEverything)).toBeInTheDocument();
});

test("two wishes that a dish has no sentence for share one line", async () => {
  await openDish("Pad kra pao");
  for (const name of ["Less spicy", "Less oil"]) await wish(name).click();
  for (const name of ["less spicy", "less oil"]) await everyDish(name).click();
  await backToFood();
  await dish("Khao man gai").click();
  await expect
    .element(
      page.getByText(
        "Not in this order: less spicy, less oil. You ask for them in every dish where a sentence fits.",
      ),
    )
    .toBeVisible();
});

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i a press on the box says where the wish counts, and nothing else moves or goes",
  async (width, height) => {
    await page.viewport(width, height);
    const local = new Map<string, string>();
    const first = await openDish("Pad kra pao", local);
    for (const name of ["Less oil", "Less spicy"]) await wish(name).click();
    const main = page.getByRole("main").element();
    const box = everyDish("less oil").element();
    box.scrollIntoView({ block: "center" });
    await expect.element(newLineHint()).not.toBeInTheDocument();
    await settle(main);
    const places = () =>
      [...main.querySelectorAll("button, input, h1, h2, li")]
        .filter((one) => one.checkVisibility())
        .map((one) => one.getBoundingClientRect().top);
    const before = places();
    await userEvent.click(box);
    const news = page.getByText("Now in every dish where it fits.");
    await expect.element(news).toBeInViewport({ ratio: 1 });
    await expect.element(news).toHaveAttribute("aria-live", "polite");
    await expect
      .element(page.getByText("Kept for next time. Tap a tick to undo it."))
      .toBeVisible();
    await settle(main);
    expect(places()).toEqual(before);
    await first.close();
    await mountApp("/food/pad-kra-pao", { content, local });
    await expect.element(everyDish("less oil")).toBeChecked();
    await expect.element(news).not.toBeInTheDocument();
  },
);

test.each([
  [1280, 720],
  [1440, 900],
])(
  "at %i x %i the reasons stand on the slip, so the wishes on the cloth stay where they are",
  async (width, height) => {
    await page.viewport(width, height);
    await openDish("Pad kra pao");
    for (const name of ["Less spicy", "Less oil"]) await wish(name).click();
    for (const name of ["less spicy", "less oil"]) await everyDish(name).click();
    await backToFood();
    await dish("Khao pad").click();
    const slip = page.getByRole("region", { name: "Your order" });
    await expect.element(slip.getByText(/^Not in this order: less spicy\./)).toBeVisible();
    await settle(page.getByRole("main").element());
    const before = wish("Less oil").element().getBoundingClientRect().top;
    await wish("Less oil").click();
    await expect.element(slip.getByText("Less oil in every other dish")).toBeVisible();
    await settle(page.getByRole("main").element());
    expect(wish("Less oil").element().getBoundingClientRect().top).toBeCloseTo(before, 0);
  },
);

test("a wish that was chosen by hand stays when it is no longer asked for in every dish", async () => {
  await openDish("Pad kra pao");
  await wish("Less oil").click();
  await everyDish("less oil").click();
  await backToFood();
  await dish("Khao pad").click();
  await everyDish("less oil").click();
  await expect.element(everyDish("less oil")).not.toBeChecked();
  await backToFood();
  expect(cardOf("pad-kra-pao")).toContain("You ask for: less oil");
  expect(cardOf("khao-pad")).toContain("You ask for: less oil");
  expect(cardOf("pad-see-ew")).not.toContain("You ask for");
});

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i a wish that is off in one dish ends in the others from there, and its box stays to take that back",
  async (width, height) => {
    await page.viewport(width, height);
    await openDish("Pad kra pao");
    await wish("Less spicy").click();
    await everyDish("less spicy").click();
    await wish("Less spicy").click();
    const others = everyDish("less spicy", "other ");
    await others.click();
    await expect.element(others).not.toBeChecked();
    await expect.element(page.getByText("No longer in every dish.")).toBeVisible();
    await expect.element(page.getByRole("checkbox")).toBeVisible();
    await others.click();
    await expect.element(others).toBeChecked();
    await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
    await others.click();
    await wish("Less spicy").click();
    await expect.element(others).not.toBeInTheDocument();
    await expect.element(everyDish("less spicy")).not.toBeChecked();
    await wish("Less spicy").click();
    await backToFood();
    expect(cardOf("som-tam")).not.toContain("You ask for");
    await dish("Pad kra pao").click();
    await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
    await expect.element(page.getByRole("checkbox")).not.toBeInTheDocument();
  },
);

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

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i a wish that ends in every dish says where it stays, until the next tap",
  async (width, height) => {
    await page.viewport(width, height);
    await openDish("Pad kra pao");
    await wish("Less oil").click();
    await everyDish("less oil").click();
    await everyDish("less oil").click();
    const only = page.getByText("Now only in this dish.");
    await expect.element(only).toBeVisible();
    await expect.element(only).toHaveAttribute("aria-live", "polite");
    await wish("Fried egg").click();
    await expect.element(only).not.toBeInTheDocument();
    await everyDish("less oil").click();
    await backToFood();
    await dish("Khao pad").click();
    await everyDish("less oil").click();
    await expect
      .element(page.getByText("No longer in every dish. It stays in this one."))
      .toBeVisible();
  },
);

test("the box keeps its shape beside the longest wish in large text on a narrow phone", async () => {
  await page.viewport(320, 640);
  await openDish("Pad see ew");
  growText(1.3);
  await wish("Lots of vegetables").click();
  await everyDish("lots of vegetables").click();
  await wish("Lots of vegetables").click();
  const box = everyDish("lots of vegetables", "other ");
  await expect.element(box).toBeChecked();
  const { width, height } = box.element().getBoundingClientRect();
  expect(width).toBeCloseTo(height, 1);
  expect(document.documentElement.scrollWidth).toBe(320);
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
    const stays = page.getByText("Kept for next time. Tap a tick to undo it.");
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
  await openDish("Pad kra pao");
  await wish("Less spicy").click();
  await everyDish("less spicy").click();
  await backToFood();
  await dish("Som tam").click();
  await wish("Less spicy").click();
  await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
  for (const isOn of ["true", "false"]) {
    await wish("No chili").click();
    await expect.element(wish("No chili")).toHaveAttribute("aria-pressed", isOn);
    await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
  }
});

test("less spicy comes back after no chili was tried, and no chili needs no reason", async () => {
  await openDish("Pad kra pao");
  await wish("Less spicy").click();
  await everyDish("less spicy").click();
  await backToFood();
  await dish("Som tam").click();
  await wish("No chili").click();
  await expect.element(wish("Less spicy")).toHaveAttribute("aria-pressed", "false");
  await expect.element(page.getByText(/^Not in this order/)).not.toBeInTheDocument();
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

test("a wish that would sound like a diet is not offered for every dish", async () => {
  await openDish("Pad Thai");
  await wish("Don't add sugar").click();
  await expect.element(page.getByText(/^The sauce is usually made in advance/)).toBeInTheDocument();
  await expect.element(page.getByRole("checkbox")).not.toBeInTheDocument();
});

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
])(
  "at %i x %i and zoom %i the wishes, their tick and the new line fit",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    await openDish("Pad kra pao");
    if (zoom > 1) await zoomText(zoom);
    for (const name of ["Less oil", "More meat", "Less rice"]) await wish(name).click();
    await expect.element(everyDish("less rice")).toBeInTheDocument();
    const main = page.getByRole("main").element();
    await settle(main);
    const group = page.getByRole("group", { name: "Change your order" }).element();
    expectNoHorizontalOverflow(group);
    expectReadable(group);
    for (const button of group.querySelectorAll("button"))
      expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(document.documentElement.scrollWidth).toBe(width);
  },
);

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

function everyDish(name: string, which = "") {
  return page.getByRole("checkbox", { name: `Ask for ${name} in every ${which}dish` });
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

/** Whether the whole text stands in the window with nothing over it, on the slip or over the buttons at the foot. */
function isNoteInSight(note: string): boolean {
  const places = [
    ...document.querySelectorAll(
      '[data-slot="change-note"], [data-slot="new-line-below"] span span',
    ),
  ];
  return places.some((place) => {
    if (place.textContent !== note) return false;
    const { left, right, top, bottom } = place.getBoundingClientRect();
    return [top + 2, bottom - 2].every((y) => {
      const over = document.elementFromPoint((left + right) / 2, y);
      return over !== null && (place.contains(over) || over.contains(place));
    });
  });
}
