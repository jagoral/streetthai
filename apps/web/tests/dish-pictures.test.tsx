import type { Dish } from "@streetthai/content";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { FoodList } from "../src/features/food/food-list.tsx";
import { mountScreen, useRidePage } from "./ball-ride-harness.tsx";
import { packDish, worstCaseDish } from "./dish-content.ts";
import { channelsOf, paintedAt, shownUse } from "./painted-picture.ts";
import { boxOf, expectNoHorizontalOverflow, settle } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

useRidePage();

beforeEach(async () => {
  await page.viewport(390, 844);
});

test("each dish has its own picture at the right edge of its row", async () => {
  await open([packDish("pad-thai"), packDish("green-curry")]);
  expect(pictures().map(shownFile)).toEqual(["pad-thai", "green-curry"]);
  for (const picture of pictures()) {
    expect(boxOf(picture)).toMatchObject({ width: 88, height: 88 });
    expect(boxOf(picture).right).toBe(390 - 24);
    expect(shownDrawing(picture)).toBe("large");
  }
});

test("a phone 360 px wide gets the small and simple drawing", async () => {
  await page.viewport(360, 640);
  await open([packDish("pad-thai")]);
  const [picture] = pictures();
  if (picture === undefined) throw new Error("the dish has no picture");
  expect(boxOf(picture)).toMatchObject({ width: 72, height: 72 });
  expect(shownDrawing(picture)).toBe("small");
});

test("a dish without a true picture has none, and boat noodles are one: the order has pork and the drawing beef", async () => {
  await open([packDish("boat-noodles"), packDish("massaman-curry"), worstCaseDish()]);
  expect(pictures()).toEqual([]);
});

test("a screen reader hears the name of the dish and no picture", async () => {
  await open([packDish("pad-thai")]);
  const [picture] = pictures();
  expect(picture?.getAttribute("aria-hidden")).toBe("true");
  await expect
    .element(page.getByRole("link", { name: packDish("pad-thai").name, exact: true }))
    .toBeVisible();
});

test("the browser paints the plate in the colours of the theme", async () => {
  await open([packDish("pad-kra-pao")]);
  const [picture] = pictures();
  if (picture === undefined) throw new Error("the dish has no picture");
  for (const theme of ["light", "dark"]) {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await settle(page.getByRole("main").element());
    const rim = getComputedStyle(document.documentElement).getPropertyValue("--dish-rim");
    expect(await paintedAt(picture, 0.5, 0.045)).toEqual(channelsOf(rim));
  }
});

test("with very large text the name takes the place of the picture", async () => {
  await page.viewport(360, 640);
  await zoomText(2);
  await open([packDish("pad-thai")]);
  expect(pictures().map((picture) => boxOf(picture).width)).toEqual([0]);
  expectNoHorizontalOverflow(page.getByRole("main").element());
});

async function open(dishes: readonly Dish[]) {
  mountScreen(() => <FoodList dishes={dishes} />);
  await expect.element(page.getByRole("list")).toBeVisible();
}

function pictures(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="dish-picture"]')];
}

function shownHref(picture: Element): string {
  return shownUse(picture).getAttribute("href") ?? "";
}

function shownDrawing(picture: Element): string | undefined {
  return shownHref(picture).split("#")[1];
}

function shownFile(picture: Element): string | undefined {
  return /([a-z-]+)\.svg/.exec(shownHref(picture))?.[1];
}
