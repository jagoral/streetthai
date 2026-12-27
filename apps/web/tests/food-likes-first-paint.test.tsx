import { designTokensCss } from "@streetthai/ui";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeAll, expect, onTestFinished, test } from "vitest";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { likesMark } from "../src/components/device-marks.tsx";
import { DishDesktop } from "../src/features/food/dish-desktop.tsx";
import { DishScreen } from "../src/features/food/dish-screen.tsx";
import { createFoodLikes, foodLikesKey } from "../src/features/food/food-likes.ts";
import { FoodMenu } from "../src/features/food/food-menu.tsx";
import { areaKey } from "../src/lib/area.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import globalCss from "../src/styles.css?inline";
import { changesOf, packDish, packDishes } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { mapStorage } from "./map-storage.ts";

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

test.for(["food", "dish", "dish on a desktop"] as const)(
  "%s never shows the usual list or order first to somebody with likes",
  async (name) => {
    const { html, container } = await serverPage(name, "not-spicy fried-egg");
    expect(container.textContent).toContain("Pad kra pao");
    expect(usualInSight(container)).toBe(false);

    const seen: boolean[] = [];
    const observer = new MutationObserver(() => seen.push(usualInSight(container)));
    observer.observe(html, { attributes: true, childList: true, subtree: true });
    const root = hydrateRoot(container, await screen(name, "not-spicy fried-egg"));
    onTestFinished(() => {
      observer.disconnect();
      root.unmount();
    });
    await expect.poll(() => likedInSight(container)).toBe(true);
    expect(seen).toContain(false);
    expect(seen).not.toContain(true);
  },
);

test("without likes the whole page is there from the first paint", async () => {
  const { container } = await serverPage("dish", "");
  expect(usualInSight(container)).toBe(true);
});

test("the mark reads the likes of the person whose area is the current one", () => {
  expect([isMarked(""), isMarked("area-two:")]).toEqual([true, false]);
});

type ScreenName = "food" | "dish" | "dish on a desktop";

/** The HTML as the server sends it, on the device of somebody with these likes. */
async function serverPage(name: ScreenName, likes: string) {
  const html = document.documentElement;
  if (likes !== "") html.dataset["likes"] = "";
  const container = document.createElement("div");
  container.innerHTML = renderToString(await screen(name, likes));
  document.body.append(container);
  onTestFinished(() => {
    container.remove();
    delete html.dataset["likes"];
  });
  return { html, container };
}

async function screen(name: ScreenName, liked: string) {
  const likes = createFoodLikes(() => mapStorage(new Map([[foodLikesKey, liked]])));
  const memory = createStageMemory();
  const dish = packDish("pad-kra-pao");
  const shared = { dish, likes, memory, changes: changesOf(dish.slug), audio, slower };
  const router = createRouter({
    routeTree: createRootRoute({
      component: () =>
        name === "food" ? (
          <FoodMenu dishes={packDishes()} memory={memory} likes={likes} />
        ) : name === "dish" ? (
          <DishScreen {...shared} voice="male" />
        ) : (
          <DishDesktop {...shared} dishes={packDishes()} voice="male" />
        ),
    }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return <RouterProvider router={router} />;
}

const audio = new FakeAudioPlayer();
const slower = createSlowerStore();

/** Whether a button that the likes press is in sight and not pressed. */
function usualInSight(container: HTMLElement): boolean {
  return buttonsInSight(container).some((button) => button.ariaPressed === "false");
}

function likedInSight(container: HTMLElement): boolean {
  return buttonsInSight(container).some((button) => button.ariaPressed === "true");
}

function buttonsInSight(container: HTMLElement): readonly HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>("button[aria-pressed]")].filter(
    (button) =>
      /^(Not spicy|Fried egg)/u.test(button.textContent) &&
      getComputedStyle(button).visibility === "visible",
  );
}

/** Whether the page is marked when somebody in the first area likes chicken and `area` is the current one. */
function isMarked(area: string): boolean {
  localStorage.setItem(foodLikesKey, "chicken");
  localStorage.setItem(areaKey, area);
  delete document.documentElement.dataset["likes"];
  new Function(likesMark)();
  const marked = document.documentElement.dataset["likes"] !== undefined;
  delete document.documentElement.dataset["likes"];
  localStorage.clear();
  return marked;
}
