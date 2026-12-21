import type { Dish, DishSentence } from "@streetthai/content";
import { designTokens, designTokensCss } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { DishScreen } from "../src/features/food/dish-screen.tsx";
import { FoodList } from "../src/features/food/food-list.tsx";
import globalCss from "../src/styles.css?inline";
import { seedDishes, worstCaseDish } from "./dish-content.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";

const mounted: MountedRoutes[] = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

afterEach(async () => {
  for (const routes of mounted.splice(0)) {
    routes.unmount();
  }
  await page.viewport(414, 896);
});

test("/food lists every loaded dish and each row opens /food/$slug", async () => {
  const dishes = [...seedDishes(), worstCaseDish()];
  const { router } = mountFood(dishes, "/food");

  await expect.element(page.getByRole("heading", { level: 1, name: "Food" })).toBeVisible();
  const rows = page.getByRole("list").getByRole("link");
  await expect.element(rows.first()).toBeVisible();
  expect(rows.elements().map((row) => row.getAttribute("href"))).toEqual(
    dishes.map(({ slug }) => `/food/${slug}`),
  );

  const [dish] = dishes;
  if (dish === undefined) throw new Error("the seed has no dishes");
  await page.getByRole("link", { name: dish.name }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: dish.name })).toBeVisible();
  expect(router.state.location.pathname).toBe(`/food/${dish.slug}`);

  await page.getByRole("link", { name: "Food" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Food" })).toBeVisible();
});

test("/food says so when no dishes are loaded", async () => {
  mountFood([], "/food");

  await expect.element(page.getByText("No dishes yet.")).toBeVisible();
  expect(page.getByRole("list").elements()).toEqual([]);
});

test("the dish page shows the name and the kráp sentence at 48px with its Sound Spelling to show the vendor", async () => {
  const [dish] = seedDishes();
  if (dish === undefined) throw new Error("the seed has no dishes");
  mountDish(dish);

  await expect.element(page.getByRole("heading", { level: 1, name: dish.name })).toBeVisible();
  const block = page.getByRole("region", { name: "Show this to the vendor" });
  await expect.element(block).toBeVisible();
  expectSentence(block.element(), dish.sentences.male);
});

test("the kráp/kâ toggle swaps between the two stored sentences without splicing a particle", async () => {
  const dish = worstCaseDish();
  mountDish(dish);

  const choice = page.getByRole("group", { name: "Your polite word" });
  const krap = choice.getByRole("button", { name: dish.sentences.male.particle });
  const ka = choice.getByRole("button", { name: dish.sentences.female.particle });
  await expect.element(krap).toHaveAttribute("aria-pressed", "true");
  await expect.element(ka).toHaveAttribute("aria-pressed", "false");
  const block = page.getByRole("region", { name: "Show this to the vendor" }).element();
  expectSentence(block, dish.sentences.male);

  await ka.click();
  await expect.element(ka).toHaveAttribute("aria-pressed", "true");
  await expect.element(krap).toHaveAttribute("aria-pressed", "false");
  expectSentence(block, dish.sentences.female);

  await krap.click();
  await expect.element(krap).toHaveAttribute("aria-pressed", "true");
  expectSentence(block, dish.sentences.male);
});

test("at 360px the longest dish sentence with stacked tone marks renders without clipping", async () => {
  await page.viewport(360, 740);
  const dish = worstCaseDish();
  mountDish(dish);

  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  expectNoClipping(page.getByRole("main").element());

  await page.getByRole("button", { name: dish.sentences.female.particle }).click();
  await expect
    .element(page.getByRole("button", { name: dish.sentences.female.particle, pressed: true }))
    .toBeVisible();
  expectNoClipping(page.getByRole("main").element());
});

function mountFood(dishes: readonly Dish[], initialPath: string): MountedRoutes {
  const routes = mountRoutes({
    initialPath,
    routes: [
      { path: "/food", component: () => <FoodList dishes={dishes} /> },
      {
        path: "/food/$slug",
        component: function DishRoute() {
          const { slug } = useParams({ strict: false });
          const dish = dishes.find((candidate) => candidate.slug === slug);
          return dish === undefined ? null : <DishScreen dish={dish} />;
        },
      },
    ],
  });
  mounted.push(routes);
  return routes;
}

function mountDish(dish: Dish): MountedRoutes {
  return mountFood([dish], `/food/${dish.slug}`);
}

function expectSentence(block: Element, sentence: DishSentence): void {
  const thai = block.querySelector<HTMLElement>("[lang=th]");
  if (thai === null) throw new Error("the vendor block has no Thai sentence");
  expect(thai.textContent).toBe(sentence.thai);
  expect(getComputedStyle(thai).fontSize).toBe(designTokens.light.text.thaiXl.size);
  const syllables = [...block.querySelectorAll<HTMLElement>("[data-tone]")];
  expect(syllables.map((syllable) => syllable.dataset["tone"])).toEqual(
    sentence.syllables.map(({ tone }) => tone),
  );
  expect(syllables.map((syllable) => syllable.firstElementChild?.textContent)).toEqual(
    sentence.syllables.map(
      ({ soundSpelling, joinsNext }) => `${soundSpelling}${joinsNext ? "-" : ""}`,
    ),
  );
}

function expectNoClipping(container: Element): void {
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  const clipped = [container, ...container.querySelectorAll("*")]
    .filter((element) => !(element instanceof SVGElement) || element instanceof SVGSVGElement)
    .filter((element) => !element.classList.contains("sr-only"))
    .filter(
      (element) =>
        element.scrollWidth > (element.clientWidth || element.scrollWidth) ||
        element.getBoundingClientRect().right > window.innerWidth ||
        (getComputedStyle(element).overflowY !== "visible" &&
          element.scrollHeight > (element.clientHeight || element.scrollHeight)),
    )
    .map((element) => `${element.tagName} ${element.className}`);
  expect(clipped).toEqual([]);
}
