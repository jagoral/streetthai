import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { notEverything } from "../src/features/food/dish-words.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces, wholeLibrary } from "./places-device.ts";

useAppPage("places-food-test", [390, 844]);

const dishes = await wholeLibrary.listDishes();

test("rule 2: Dishes is the menu of today, and each of its links stays in the three places", async () => {
  await mountPlaces(where.dishes);
  await expect.element(title("Dishes")).toBeVisible();
  const links = [...document.querySelectorAll("main a[data-dish]")];
  expect(links.map((link) => link.getAttribute("href")).toSorted()).toEqual(
    dishes.map(({ slug }) => dish(slug)).toSorted(),
  );
  await page.getByRole("button", { name: "Not spicy" }).click();
  await expect.element(page.getByRole("heading", { name: "Not spicy: 16 dishes" })).toBeVisible();
  expect(linksToToday()).toEqual([]);
  expect(tabs()).toEqual(["Today", "My days", "Phrases"]);
});

test("a dish does all that it does today: wishes, the meat, Learn to say it, the vendor, and it remembers", async () => {
  const app = await mountPlaces(where.dishes);
  await page.getByRole("link", { name: "Pad kra pao", exact: true }).click();
  await expect.element(title("Pad kra pao")).toBeVisible();
  expect([...linksToToday(), ...tabs()]).toEqual([]);

  await wish("Fried egg").click();
  await expect.element(wish("Fried egg")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Change minced pork", exact: true }).click();
  const meat = page.getByRole("list", { name: "Choose the meat" });
  await meat.getByRole("button", { name: /Chicken$/ }).click();
  await expect.element(meat).not.toBeInTheDocument();

  await page.getByRole("button", { name: "Show the vendor" }).click();
  const vendor = page.getByRole("dialog");
  await expect.element(vendor.getByText("Pad kra pao with chicken", { exact: true })).toBeVisible();
  await expect.element(vendor.getByText("Add a fried egg, please.")).toBeVisible();
  app.router.history.back();
  await expect.element(vendor).not.toBeInTheDocument();

  await page.getByRole("button", { name: "Learn to say it" }).click();
  await expect.element(title("Pad kra pao")).not.toBeInTheDocument();
  app.router.history.back();
  await expect.element(title("Pad kra pao")).toBeVisible();

  await page.getByRole("link", { name: "Back to Dishes" }).click();
  const inMenu = page.getByRole("link", { name: "Pad kra pao", exact: true });
  await expect.element(inMenu).toHaveAccessibleDescription(/chicken, fried egg/);
  await inMenu.click();
  await expect.element(wish("Fried egg")).toHaveAttribute("aria-pressed", "true");
});

test("rule 22: on a small phone the sounds of every order can be read over the keys", async () => {
  await page.viewport(360, 640);
  const app = await mountPlaces(where.dishes);
  const covered: string[] = [];
  for (const { slug, name } of dishes) {
    await app.router.navigate({ to: where.dish, params: { slug } });
    await expect.element(title(name)).toBeVisible();
    const keys = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
    const sounds = largeWords();
    expect({ slug, hasSounds: sounds.length > 0 }).toEqual({ slug, hasSounds: true });
    const isOver = (one: Element) => one.getBoundingClientRect().bottom <= (keys?.top ?? 0);
    if (!sounds.every(isOver)) covered.push(slug);
  }
  expect(covered).toEqual([]);
});

/** The sounds of the order, which are larger than the meanings under them. */
function largeWords(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="order-lines"] *')].filter(
    (one) =>
      [...one.childNodes].some(({ nodeType }) => nodeType === Node.TEXT_NODE) &&
      Number.parseFloat(getComputedStyle(one).fontSize) > 20,
  );
}

test("rule 21: the sentence on allergies stands in full with each of the 30 dishes, and ends Dishes", async () => {
  const app = await mountPlaces(where.dishes);
  await expect.element(title("Dishes")).toBeVisible();
  const last = document.querySelector("main")?.lastElementChild;
  expect(last?.textContent).toBe(notEverything);
  for (const { slug, name } of dishes) {
    await app.router.navigate({ to: where.dish, params: { slug } });
    await expect.element(title(name)).toBeVisible();
    expect([slug, page.getByText(notEverything).elements().length]).toEqual([slug, 1]);
  }
});

test("rule 24: a dish leads back to Dishes at its old place, where it has the focus, and Dishes to Eat and drink", async () => {
  const app = await mountPlaces(where.dishes);
  const mango = page.getByRole("link", { name: "Mango sticky rice", exact: true });
  await mango.click();
  await expect.element(title("Mango sticky rice")).toBeVisible();
  await page.getByRole("link", { name: "Back to Dishes" }).click();
  await expect.poll(app.address).toBe(where.dishes);
  await expect.element(mango).toHaveFocus();
  await expect.element(mango).toBeInViewport();
  await page.getByRole("link", { name: "Back to Eat and drink" }).click();
  await expect.element(title("Eat and drink")).toBeVisible();
});

test("rule 24: on a laptop the arrow keys go through the dishes, and Escape leads back to the one that is open", async () => {
  await page.viewport(1280, 800);
  const app = await mountPlaces(where.dishes);
  await page.getByRole("link", { name: "Pad kra pao", exact: true }).click();
  await expect.poll(app.address).toBe(dish("pad-kra-pao"));
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(app.address).toBe(dish("khao-man-gai"));
  await expect.element(page.getByRole("link", { name: "Back to Dishes" })).toBeVisible();
  expect(linksToToday()).toEqual([]);
  expect(tabs()).toEqual(["Today", "My days", "Phrases"]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe(where.dishes);
  await expect.element(page.getByRole("link", { name: "Khao man gai", exact: true })).toHaveFocus();
});

/** The links that lead to the food of today. */
function linksToToday(): readonly string[] {
  return [...document.querySelectorAll('a[href^="/food"]')].map((link) => link.outerHTML);
}

/** The tabs that somebody sees in the bar or the rail. */
function tabs(): readonly (string | null)[] {
  return page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link")
    .elements()
    .map((link) => link.textContent)
    .filter((name) => name !== "" && name !== "Settings");
}

function wish(name: string) {
  return page
    .getByRole("group", { name: "Change your order" })
    .getByRole("button", { name, exact: true });
}

function dish(slug: string): string {
  return where.dish.replace("$slug", slug);
}

function title(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}
