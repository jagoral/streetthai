import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { notEverything } from "../src/features/food/dish-words.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { boxOf, expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";
import { shortOrdersOf } from "./short-orders.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

useAppPage("food-likes-test", [390, 844]);

afterEach(resetZoom);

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
  "at %i x %i Food and its dishes open the way a learner likes it, in silence, and every dish is still there",
  async (width, height) => {
    await page.viewport(width, height);
    const { audio, address, router } = await mountApp("/food", { content });
    const all = dishes();
    await choose("Not spicy", "Chicken", "Fried egg");
    await expect
      .element(
        page.getByText(
          "You like: not spicy, chicken, fried egg. Dishes that usually have chicken come first.",
        ),
      )
      .toBeVisible();
    await expect.element(taste("Not spicy")).toHaveAttribute("aria-pressed", "true");
    await expect.element(own().getByRole("link", { name: "Pad kra pao" })).toBeVisible();
    await expect.element(page.getByRole("heading", { name: "Not spicy: 17 dishes" })).toBeVisible();
    expect(dishes()).toHaveLength(18);
    expect(dishes().slice(0, 4).toSorted()).toEqual([
      "gai-yang",
      "khao-man-gai",
      "khao-mok-gai",
      "pad-kra-pao",
    ]);
    await page.getByRole("button", { name: "Show all dishes" }).click();
    await expect.poll(() => dishes().toSorted()).toEqual(all.toSorted());
    const kraPao = page.getByRole("link", { name: "Pad kra pao" });
    const words = () => kraPao.element().textContent;
    await expect.poll(words).toContain("You ask for: chicken, fried egg, less spicy");
    expect(words()).toContain("minced pork");
    await expect.element(own()).not.toBeInTheDocument();
    await kraPao.click();
    await expect.poll(address).toBe("/food/pad-kra-pao");
    for (const name of ["Fried egg", "Less spicy"])
      await expect
        .element(page.getByRole("button", { name, exact: true }))
        .toHaveAttribute("aria-pressed", "true");
    await expect
      .element(page.getByRole("button", { name: "Play: Pad kra pao with chicken" }))
      .toBeInTheDocument();
    await expect
      .element(page.getByText("Usually spicy. You ask for less, but it can still be hot."))
      .toBeVisible();
    await expect.element(page.getByText("Opened the way you like it.")).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="play-news"]')).toBeNull();
    expect(audio.started).toEqual([]);
    router.history.back();
    await expect.poll(address).toBe("/food");
  },
);

test("a change of one order stays with this order, and new likes leave it as it is", async () => {
  const { address, router } = await mountApp("/food", { content });
  await choose("Fried egg", "Less oil");
  await page.getByRole("link", { name: "Pad kra pao" }).click();
  await egg().click();
  await expect.element(page.getByText("Changed for this order only.")).toBeVisible();
  router.history.back();
  await expect.poll(address).toBe("/food");
  await expect.element(page.getByText("You like: fried egg, less oil.")).toBeVisible();
  await page.getByRole("link", { name: "Pad kra pao" }).click();
  await expect.element(egg()).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Change for all dishes" }).click();
  await sheet().getByRole("button", { name: "Crispy pork" }).click();
  await sheet().getByRole("button", { name: "Done" }).click();
  await expect
    .element(page.getByRole("button", { name: "Play: Pad kra pao with crispy pork" }))
    .toBeInTheDocument();
  await expect.element(egg()).toHaveAttribute("aria-pressed", "false");
  await expect.element(page.getByText("Changed for this order only.")).toBeVisible();
});

test("a meat without a line of its own is neither on the plate nor in the order", async () => {
  await mountApp("/food", {
    content: { ...content, getShortOrders: frozenCatalog.getShortOrders },
  });
  await choose("Shrimp", "Fried egg");
  await page.getByRole("link", { name: "Pad kra pao" }).click();
  await expect.element(egg()).toHaveAttribute("aria-pressed", "true");
  const layers = [...document.querySelectorAll('main [data-plate="pad-kra-pao"] use')].map(
    (layer) => layer.getAttribute("href"),
  );
  expect(layers.length).toBeGreaterThan(0);
  expect(layers.filter((href) => href?.includes("shrimp"))).toEqual([]);
});

test("a taste that somebody presses shows only its own dishes, and taking out a wish does not undo it", async () => {
  await mountApp("/food", { content });
  await choose("Not spicy", "Beef", "Less oil");
  await expect.element(own()).toBeVisible();
  await expect
    .element(page.getByText("You like: not spicy, beef, less oil. Pad kra pao opens with beef."))
    .toBeVisible();
  await page.getByRole("button", { name: "Show all dishes" }).click();
  await expect.element(own()).not.toBeInTheDocument();
  await choose("Less oil");
  await expect
    .element(
      page.getByText(
        "You like: not spicy, beef. Pad kra pao opens with beef. Showing all dishes for now.",
      ),
    )
    .toBeVisible();
  await expect.element(taste("Not spicy")).toHaveAttribute("aria-pressed", "false");
  await choose("Spicy");
  await expect.element(taste("Spicy")).toHaveAttribute("aria-pressed", "true");
  await expect.element(own()).not.toBeInTheDocument();
});

test("a dish says what it has no line for", async () => {
  await mountApp("/food", { content });
  await choose("Chicken", "Less oil");
  await page.getByRole("link", { name: "Pad kra pao" }).click();
  await expect
    .element(page.getByText("There is no Thai sentence here for less oil."))
    .toBeVisible();
});

test("after Clear all on a dish the focus is on the link again", async () => {
  await mountApp("/food", { content });
  await choose("Fried egg");
  await page.getByRole("link", { name: "Pad kra pao" }).click();
  const link = page.getByRole("button", { name: "Change for all dishes" });
  await link.click();
  await sheet().getByRole("button", { name: "Clear all" }).click();
  await sheet().getByRole("button", { name: "Done" }).click();
  await expect.element(sheet()).not.toBeInTheDocument();
  await expect.element(link).toHaveFocus();
});

test("on a desktop Tab reaches Your pad kra pao first", async () => {
  await page.viewport(1280, 800);
  await mountApp("/food", { content });
  await choose("Not spicy", "Chicken");
  await expect
    .element(own().getByRole("link", { name: "Pad kra pao" }))
    .toHaveAttribute("tabindex", "0");
  expect(document.querySelectorAll('a[data-dish][tabindex="0"]')).toHaveLength(1);
});

test("Clear all brings the first Food back, and the browser's Back closes only the list", async () => {
  const { address, router } = await mountApp("/food", { content });
  await choose("Spicy", "Beef");
  await page.getByRole("button", { name: "What you like" }).click();
  await sheet().getByRole("button", { name: "Clear all" }).click();
  await expect.element(sheet().getByRole("button", { name: "Clear all" })).not.toBeInTheDocument();
  router.history.back();
  await expect.element(sheet()).not.toBeInTheDocument();
  expect(address()).toBe("/food");
  await expect
    .element(page.getByText("Open a dish to learn how to order it in Thai."))
    .toBeVisible();
  await expect.element(taste("Spicy")).toHaveAttribute("aria-pressed", "false");
});

test.each([
  [320, 568, 1],
  [390, 844, 2],
  [1024, 768, 1],
  [1280, 660, 1],
])(
  "at %i x %i and zoom %i the list fits, with the warning word for word",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    await mountApp("/food", { content });
    if (zoom > 1) await zoomText(zoom);
    await page.getByRole("button", { name: "What you like" }).click();
    await expect.element(sheet()).toBeVisible();
    await settle(sheet().element());
    await expect.element(sheet().getByText(notEverything)).toBeInTheDocument();
    expectNoHorizontalOverflow(sheet().element());
    expectReadable(sheet().element());
    for (const button of sheet().getByRole("button").elements())
      expect(Math.min(boxOf(button).height, boxOf(button).width)).toBeGreaterThanOrEqual(44);
  },
);

test.each([
  [320, 568],
  [1024, 768],
])(
  "at %i x %i a dish with likes keeps its order and its warning in place",
  async (width, height) => {
    await page.viewport(width, height);
    await mountApp("/food", { content });
    await choose("Not spicy", "Crispy pork", "Fried egg");
    await page.getByRole("button", { name: "Show all dishes" }).click();
    await page.getByRole("link", { name: "Pad kra pao" }).click();
    const main = page.getByRole("main").element();
    await expect
      .element(page.getByText("Usually spicy. You ask for less, but it can still be hot."))
      .toBeVisible();
    await settle(main);
    const why = main.querySelector('[data-slot="likes-on-dish"]') ?? main;
    expectNoHorizontalOverflow(why);
    expectReadable(why);
    expect(document.documentElement.scrollWidth).toBe(width);
  },
);

async function choose(...names: readonly string[]): Promise<void> {
  await page.getByRole("button", { name: "What you like" }).click();
  for (const name of names) await sheet().getByRole("button", { name, exact: true }).click();
  await sheet().getByRole("button", { name: "Done" }).click();
  await expect.element(sheet()).not.toBeInTheDocument();
}

function sheet() {
  return page.getByRole("dialog", { name: "What you like" });
}

function taste(name: string) {
  return page
    .getByRole("group", { name: "Choose by taste" })
    .getByRole("button", { name, exact: true });
}

function egg() {
  return page.getByRole("button", { name: "Fried egg", exact: true });
}

function own() {
  return page.getByRole("region", { name: "Your pad kra pao" });
}

function dishes(): readonly string[] {
  return [...document.querySelectorAll<HTMLElement>("a[data-dish]")].map(
    ({ dataset }) => dataset["dish"] ?? "",
  );
}
