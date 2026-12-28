import { createFoodMemory } from "../src/features/food/food-memory.ts";
import { mapStorage } from "./map-storage.ts";
import type { Dish } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { FoodMenu } from "../src/features/food/food-menu.tsx";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { mountScreen, useRidePage } from "./ball-ride-harness.tsx";
import { packDish, worstCaseDish } from "./dish-content.ts";
import { channelsOf, paintedAt, shownUse } from "./painted-picture.ts";
import { boxOf, expectNoHorizontalOverflow, settle } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

/** Nobody has chosen anything yet. */
const food = createFoodMemory(() => mapStorage());

useRidePage([390, 844]);

test("each dish has its own picture, the first one on a cloth over the whole row and the others two by two", async () => {
  await open([packDish("pad-thai"), packDish("khao-soi"), packDish("pad-see-ew")]);
  expect(pictures().map(shownFile)).toEqual(["pad-thai", "khao-soi", "pad-see-ew"]);
  const [star, left, right] = pictures().map(boxOf);
  if (star === undefined || left === undefined || right === undefined) {
    throw new Error("a dish has no picture");
  }
  const cloth = document.querySelector(".menu-cloth");
  if (cloth === null) throw new Error("the first dish has no cloth");
  expect(boxOf(cloth).width).toBeGreaterThan(left.width * 2);
  expect(star.width).toBeGreaterThan(130);
  expect(left.width).toBeGreaterThan(130);
  expect(right.top).toBe(left.top);
  expect(right.left).toBeGreaterThan(left.right);
});

test("a dish without a true picture has none, only its name and what it is", async () => {
  const radNa = packDish("rad-na");
  await open([radNa, worstCaseDish()]);
  expect(pictures()).toEqual([]);
  await expect.element(page.getByText(radNa.description)).toBeVisible();
});

test("a screen reader hears the name of the dish and no picture", async () => {
  await open([packDish("pad-thai")]);
  const [picture] = pictures();
  expect(picture?.getAttribute("aria-hidden")).toBe("true");
  await expect
    .element(page.getByRole("link", { name: packDish("pad-thai").name, exact: true }))
    .toBeVisible();
});

test("the browser paints a white plate in both themes", async () => {
  await open([packDish("pad-kra-pao")]);
  const [picture] = pictures();
  if (picture === undefined) throw new Error("the dish has no picture");
  for (const theme of ["light", "dark"]) {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await settle(page.getByRole("main").element());
    const rim = getComputedStyle(picture).getPropertyValue("--dish-rim");
    expect(await paintedAt(picture, 0.5, 0.045)).toEqual(channelsOf(rim));
  }
});

test("until the picture has come, a pale plate or bowl stands in its place", async () => {
  await open([packDish("pad-thai"), packDish("khao-soi")]);
  for (const picture of pictures()) {
    shownUse(picture).style.visibility = "hidden";
    const ground = await paintedAt(picture, 0.03, 0.97);
    expect(await paintedAt(picture, 0.5, 0.5)).not.toEqual(ground);
    expect(await paintedAt(picture, 0.5, 0.07)).not.toEqual(ground);
  }
});

test("with very large text the dishes stand one under the other", async () => {
  await page.viewport(360, 640);
  await zoomText(2);
  await open([packDish("pad-thai"), packDish("khao-soi"), packDish("pad-see-ew")]);
  const lefts = pictures()
    .slice(1)
    .map((picture) => boxOf(picture).left);
  expect(new Set(lefts).size).toBe(1);
  expectNoHorizontalOverflow(page.getByRole("main").element());
});

async function open(dishes: readonly Dish[]) {
  const memory = createStageMemory();
  mountScreen(() => (
    <FoodMenu dishes={dishes} food={food} connection={undefined} memory={memory} />
  ));
  await expect.element(page.getByRole("list")).toBeVisible();
}

function pictures(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="dish-picture"]')];
}

function shownHref(picture: Element): string {
  return shownUse(picture).getAttribute("href") ?? "";
}

function shownFile(picture: Element): string | undefined {
  return /([a-z-]+)\.svg/.exec(shownHref(picture))?.[1];
}
