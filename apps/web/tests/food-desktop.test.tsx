import { changesWith } from "../src/features/food/more-of-meat.ts";
import { createFoodMemory } from "../src/features/food/food-memory.ts";
import { mapStorage } from "./map-storage.ts";
import {
  createContentCatalog,
  particles,
  voices,
  type Dish,
  type Voice,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { DishDesktop } from "../src/features/food/dish-desktop.tsx";
import { dishGroups, inMenuOrder } from "../src/features/food/dish-groups.ts";
import { isWithoutPicture } from "../src/features/food/dish-plate.tsx";
import { FoodMenu } from "../src/features/food/food-menu.tsx";
import { orderParts } from "../src/features/food/order-parts.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { packDish, packDishes, worstCaseDish } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import type { MountedRoutes } from "./router-harness.tsx";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  pressButton,
  settle,
} from "./screen-checks.ts";

const dishes = packDishes();
const library = createContentCatalog("internal", committedLibrary);
const changes = new Map(
  await Promise.all(
    (await library.listDishes()).map(
      async ({ slug }) => [slug, await library.getOrderChanges(slug)] as const,
    ),
  ),
);
const [first, second] = dishes;
if (first === undefined || second === undefined) throw new Error("the pack has no dishes");

useRidePage([1280, 800]);

test("every order breaks into the dish and how many plates, the same in Sound Spelling and Thai", () => {
  const numbers = new Set(["nʉ̀ng", "hâa"]);
  for (const { slug, sentences } of dishes) {
    for (const voice of voices) {
      const sentence = sentences[voice];
      const { firstRow, thaiRows } = orderParts(sentence);
      const count = sentence.syllables.slice(firstRow).map(({ soundSpelling }) => soundSpelling);
      expect(count, `${slug}`).toHaveLength(3);
      expect(
        count.some((word) => numbers.has(word)),
        `${slug}`,
      ).toBe(true);
      expect([...particles], `${slug}`).toContain(count.at(-1));
      expect(thaiRows, `${slug}`).toHaveLength(2);
      expect(thaiRows?.join(""), `${slug}`).toBe(sentence.thai);
    }
  }
});

test("the menu shows every dish once by kind, and the star of each kind first and largest", async () => {
  mount("/food");
  await expect.element(page.getByRole("heading", { level: 1, name: "Dishes" })).toBeVisible();
  const groups = dishGroups(dishes);
  const titles = page.getByRole("heading", { level: 2 }).elements();
  expect(titles.map(({ textContent }) => textContent)).toEqual(groups.map(({ title }) => title));
  expect(menuLinks().map((link) => link.getAttribute("href"))).toEqual(
    inMenuOrder(dishes).map(({ slug }) => `/food/${slug}`),
  );
  expect(new Set(menuLinks().map((link) => link.getAttribute("href"))).size).toBe(dishes.length);
  for (const { star, others, kind } of groups) {
    const [other] = others.filter((dish) => !isWithoutPicture(dish));
    if (other === undefined || kind === "drinks") continue;
    const [large, small] = [star, other].map(({ slug }) => boxOf(plateOf(slug)).width);
    expect(large, `${kind}`).toBeGreaterThan((small ?? 0) * 1.2);
  }
});

test("a dish without a true picture is only words on the menu, and its name in Thai letters on its page", async () => {
  const radNa = packDish("rad-na");
  const menu = mount("/food");
  await expect.element(menuLink(radNa.name)).toBeVisible();
  expect(menuLink(radNa.name).element().querySelector("[data-plate], svg")).toBeNull();
  menu.unmount();
  mount(`/food/${radNa.slug}`);
  await expect.element(heading(radNa.name)).toBeVisible();
  const [name] = orderParts(radNa.sentences.male).thaiRows ?? [];
  expect(plateOf(radNa.slug).querySelector('[lang="th"]')?.textContent).toBe(name);
  expect(plateOf(radNa.slug).closest("[aria-hidden]")).not.toBeNull();
});

test("a press on a kind brings its dishes to the top and marks it, also the last one", async () => {
  mount("/food");
  const kinds = page.getByRole("navigation", { name: "Kinds of food" });
  await expect
    .element(kinds.getByRole("button", { name: "Rice dishes" }))
    .toHaveAttribute("aria-current", "true");
  for (const name of ["Curries and soups", "Drinks"]) {
    const kind = kinds.getByRole("button", { name });
    await kind.click();
    await expect.element(kind).toHaveAttribute("aria-current", "true");
    await expect.element(page.getByRole("heading", { level: 2, name })).toBeInViewport();
    expect(kinds.element().querySelectorAll("[aria-current]")).toHaveLength(1);
  }
});

test("the menu is one stop for Tab, the arrows move to the nearest plate and Enter opens the dish, which waits for Play", async () => {
  const { audio, router } = mount("/food");
  await expect.element(menuLink("Pad kra pao")).toBeVisible();
  expect(menuLinks().filter(({ tabIndex }) => tabIndex === 0)).toHaveLength(1);
  menuLinks()[0]?.focus();
  const steps = [
    ["{ArrowRight}", "Khao man gai"],
    ["{ArrowRight}", "Khao pad"],
    ["{ArrowDown}", "Khao kai jiao"],
    ["{ArrowUp}", "Khao pad"],
    ["{ArrowLeft}", "Khao man gai"],
    ["{ArrowLeft}", "Pad kra pao"],
    ["{ArrowLeft}", "Pad kra pao"],
    ["{ArrowUp}", "Pad kra pao"],
  ] as const;
  for (const [keys, name] of steps) {
    await userEvent.keyboard(keys);
    await expect.element(menuLink(name)).toHaveFocus();
  }
  await userEvent.keyboard("{ArrowRight}{Enter}");
  const opened = packDish("khao-man-gai");
  await expect.element(heading(opened.name)).toBeVisible();
  expect(router.state.location.pathname).toBe(`/food/${opened.slug}`);
  expect(audio.started).toEqual([]);
  await expect.element(row(opened.name)).toHaveFocus();
});

test("a dish that the arrows bring into sight stands clear of the row of kinds", async () => {
  mount("/food");
  await expect.element(menuLink("Pad kra pao")).toBeVisible();
  menuLinks()[0]?.focus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}");
  await expect.element(menuLink("Tom yum goong")).toHaveFocus();
  const kinds = boxOf(page.getByRole("button", { name: "Curries and soups" }).element());
  await expect
    .poll(() => boxOf(menuLink("Tom yum goong").element()).top)
    .toBeGreaterThan(kinds.bottom + 6);
});

test("after a press on a kind, Tab goes on to the first dish of that kind", async () => {
  mount("/food");
  await page.getByRole("button", { name: "Curries and soups" }).click();
  await expect
    .poll(() => menuLinks().filter(({ tabIndex }) => tabIndex === 0))
    .toEqual([menuLink("Tom yum goong").element()]);
});

test("chosen dishes stay one stop for Tab, which the arrows move", async () => {
  mount("/food");
  await page.getByRole("button", { name: "Not fried" }).click();
  await expect.poll(() => menuLinks()).toHaveLength(16);
  expect(menuLinks().filter(({ tabIndex }) => tabIndex === 0)).toHaveLength(1);
  menuLinks()[0]?.focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(() => document.activeElement).toBe(menuLinks()[1]);
  expect(menuLinks().filter(({ tabIndex }) => tabIndex === 0)).toEqual([menuLinks()[1]]);
});

test("under each word of an order stands what it means, when the content says it", async () => {
  const { male, female } = first.sentences;
  const wordMeanings = ["holy basil", "minced pork", "over", "rice", "one", "plate"];
  const meant = {
    ...first,
    sentences: { male: { ...male, wordMeanings }, female: { ...female, wordMeanings } },
  };
  mount(`/food/${first.slug}`, [meant]);
  const words = page.getByRole("list", { name: "Word meanings" });
  await expect
    .element(words.getByRole("listitem").first())
    .toHaveTextContent("gà-prao: holy basil");
  await expect.element(words.getByRole("listitem").last()).toHaveTextContent("kráp: polite word");
});

test("Escape goes back to the menu and the focus to the dish that was open", async () => {
  const { router } = mount("/food/khao-mok-gai");
  await expect.element(heading("Khao mok gai")).toBeVisible();
  await userEvent.keyboard("{ArrowRight}{Escape}");
  await expect.element(menuLink("Khao kai jiao")).toHaveFocus();
  expect(router.state.location.pathname).toBe("/food");
});

test("an open dish has the others of its kind under it, and the arrows go on to the next kind", async () => {
  const { router } = mount("/food/joke");
  const same = page.getByRole("list", { name: "Rice dishes" });
  await expect
    .element(same.getByRole("link", { name: "Joke" }))
    .toHaveAttribute("aria-current", "page");
  const [rice] = dishGroups(dishes);
  expect(same.getByRole("link").elements()).toHaveLength((rice?.others.length ?? 0) + 1);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(heading("Khao soi")).toBeVisible();
  await expect.element(page.getByRole("list", { name: "Noodles" })).toBeVisible();
  expect(router.history.length).toBe(1);
});

test("a click opens another dish silently, as Down does, and Space says it", async () => {
  const { audio, router } = mount("/food/pad-thai");
  await row("Pad see ew").click();
  await expect.element(heading("Pad see ew")).toBeVisible();
  expect(audio.started).toEqual([]);
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toEqual([packDish("pad-see-ew").sentences.male.clip?.url]);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(heading("Pad see ew")).not.toBeInTheDocument();
  expect(audio.started).toHaveLength(1);
  expect(router.history.length).toBe(1);
});

test("the polite word changes the order, its Thai and its clip, silently", async () => {
  const { audio, sayAs } = mount(`/food/${first.slug}`);
  await expect.element(heading(first.name)).toBeVisible();
  sayAs("female");
  await expect
    .poll(() => document.querySelector('[data-slot="stage-words"] [lang="th"]')?.textContent)
    .toBe(first.sentences.female.thai);
  expect(audio.started).toEqual([]);
  await userEvent.keyboard(" ");
  expect(audio.started).toEqual([first.sentences.female.clip?.url]);
});

test("Slower says the order slowly at once, and Space still stops and plays it", async () => {
  const { audio } = mount(`/food/${first.slug}`);
  const slower = page.getByRole("button", { name: "Slower" });
  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  expect([audio.started.length, audio.speed]).toEqual([1, 0.75]);
  await userEvent.keyboard(" ");
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await userEvent.keyboard(" ");
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  expect([audio.started.length, audio.speed]).toEqual([2, 0.75]);
});

test("Show the vendor shows the order in two rows, and Escape closes only that", async () => {
  const { audio, router } = mount(`/food/${first.slug}`);
  const opener = page.getByRole("button", { name: /Show the vendor$/ });
  await opener.click();
  const vendor = page.getByRole("dialog", { name: first.name });
  await expect.element(vendor).toBeVisible();
  const thai = document.querySelector('[role="dialog"] [lang="th"]');
  expect(thai?.textContent).toBe(first.sentences.male.thai);
  expect([...(thai?.children ?? [])].map(({ textContent }) => textContent)).toEqual(
    orderParts(first.sentences.male).thaiRows,
  );
  const note = vendor.getByText("AI voice").element();
  expect(boxOf(note).height).toBeLessThan(
    1.5 * Number.parseFloat(getComputedStyle(note).lineHeight),
  );
  await userEvent.keyboard("{Escape}");
  await expect.element(vendor).not.toBeInTheDocument();
  await expect.element(opener).toHaveFocus();
  expect(router.state.location.pathname).toBe(`/food/${first.slug}`);
  expect(audio.started).toEqual([]);
});

test("a clip that fails is said beside the player", async () => {
  const { audio } = mount(`/food/${first.slug}`);
  await expect.element(heading(first.name)).toBeVisible();
  await userEvent.keyboard(" ");
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(page.getByRole("alert")).toBeVisible();
});

test("without dishes the menu says so", async () => {
  mount("/food", []);
  await expect.element(page.getByText("No dishes yet.")).toBeVisible();
  expect(menuLinks()).toEqual([]);
});

/**
 * Every dish is measured where the words have the least width and where the window is the lowest. On larger windows
 * the same dishes are the tightest, so there the longest orders stand for all.
 */
test.each([
  [1024, 768, "the order alone", "every dish"],
  [1280, 660, "the order alone", "every dish"],
  [1280, 720, "two wishes", "the longest orders"],
  [1440, 900, "two wishes", "the longest orders"],
  [1920, 1080, "two wishes", "the longest orders"],
])(
  "at %ix%i the menu fits the width, the slip always fits the window, and with %s so does the warning, for %s of the library",
  async (width, height, fitsWith, which) => {
    await page.viewport(width, height);
    const committed = await library.listDishes();
    const [firstDish] = committed;
    if (firstDish === undefined) throw new Error("the library has no dishes");
    const menu = mount("/food", committed);
    await expect.element(menuLink(firstDish.name)).toBeVisible();
    const screen = page.getByRole("main").element();
    expectNoHorizontalOverflow(screen);
    expectTargets(screen);
    menu.unmount();

    const { router } = mount(`/food/${firstDish.slug}`, committed);
    const extras = page.getByRole("group", { name: "Change your order" });
    const slip = page.getByRole("list", { name: "Your order, line by line" });
    const measured = which === "every dish" ? committed : longestOrders(committed);
    for (const { slug, name } of measured) {
      await router.navigate({ to: `/food/${slug}`, replace: true });
      await expect.element(heading(name)).toBeVisible();
      const stage = document.querySelector("[data-ride-scroller]");
      if (stage === null) throw new Error("no stage");
      await expect.poll(() => stage.querySelector('[data-slot="stage-row"]')).not.toBeNull();
      expect(stage.scrollWidth, `${slug}`).toBeLessThanOrEqual(stage.clientWidth);
      expect(stage.scrollHeight, `${slug}`).toBeLessThanOrEqual(stage.clientHeight);
      expect(rowsOfWords(), `${slug}`).toBeLessThanOrEqual(width < 1280 ? 2 : 1);
      const wishes = changesWith(await library.getOrderChanges(slug), undefined);
      for (const { name: wish, meaning } of wishes.slice(0, 2)) {
        await pressButton(extras.getByRole("button", { name: wish }));
        await expect.element(slip.getByText(meaning)).toBeVisible();
      }
      const seen = fitsWith === "two wishes" ? stage.scrollHeight : endOfSlip();
      expect(seen, `${slug} with two wishes`).toBeLessThanOrEqual(stage.clientHeight);
      for (const { name: wish, meaning } of wishes.slice(2)) {
        await pressButton(extras.getByRole("button", { name: wish }));
        await expect.element(slip.getByText(meaning)).toBeInViewport({ ratio: 1 });
      }
      expect(stage.scrollWidth, `${slug} with every wish`).toBeLessThanOrEqual(stage.clientWidth);
    }
  },
);

test.each(["light", "dark"] as const)(
  "in %s a dish with the longest texts holds",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await page.viewport(1024, 768);
    const worst = worstCaseDish();
    const menu = mount("/food", [worst, ...dishes]);
    await expect.element(menuLink(worst.name)).toBeVisible();
    expectNoHorizontalOverflow(page.getByRole("main").element());
    expectReadable(page.getByRole("main").element());
    menu.unmount();

    mount(`/food/${worst.slug}`, [worst]);
    await expect.element(heading(worst.name)).toBeVisible();
    const stage = document.querySelector("[data-ride-scroller]");
    if (stage === null) throw new Error("no stage");
    await settle(stage);
    expect(stage.scrollWidth).toBeLessThanOrEqual(stage.clientWidth);
    expect(page.getByRole("button", { name: /^Play/ }).elements()).toEqual([]);
  },
);

/** The ten dishes whose order takes the most syllables. */
function longestOrders(all: readonly Dish[]): readonly Dish[] {
  return all.toSorted((one, other) => syllablesIn(other) - syllablesIn(one)).slice(0, 10);
}

function syllablesIn({ sentences }: Dish): number {
  return sentences.male.syllables.length;
}

interface MountedFood extends MountedRoutes {
  audio: FakeAudioPlayer;
  /** Changes the polite word, as Settings does. */
  sayAs: (voice: Voice) => void;
}

function mount(initialPath: string, shown: readonly Dish[] = dishes): MountedFood {
  const food = createFoodMemory(() => mapStorage());
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  const slower = createSlowerStore();
  const memory = createStageMemory();
  let sayAs: ((voice: Voice) => void) | undefined;

  function OpenDish() {
    const { slug } = useParams({ strict: false });
    const [voice, setVoice] = useState<Voice>("male");
    useEffect(() => {
      sayAs = setVoice;
    }, []);
    const dish = shown.find((candidate) => candidate.slug === slug);
    if (dish === undefined) return null;
    return (
      <DishDesktop
        food={food}
        dishes={shown}
        dish={dish}
        changes={changes.get(dish.slug) ?? []}
        audio={audio}
        slower={slower}
        voice={voice}
        memory={memory}
        motion={motion}
      />
    );
  }

  const routes = mountPaths({
    initialPath,
    routes: [
      {
        path: "/food",
        component: () => <FoodMenu dishes={shown} food={food} memory={memory} />,
      },
      { path: "/food/$slug", component: OpenDish },
    ],
  });
  return { ...routes, audio, sayAs: (voice) => sayAs?.(voice) };
}

function menuLinks(): HTMLAnchorElement[] {
  return [...document.querySelectorAll<HTMLAnchorElement>("main ul a")];
}

function menuLink(name: string) {
  return page.getByRole("main").getByRole("link", { name, exact: true });
}

function plateOf(slug: string): Element {
  const plate = document.querySelector(`[data-plate="${slug}"]`);
  if (plate === null) throw new Error(`no plate of ${slug}`);
  return plate;
}

function rowsOfWords(): number {
  return document.querySelectorAll('[data-slot="stage-row"]').length;
}

function row(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

function play() {
  return page.getByRole("button", { name: "Play your order" });
}

/** Where the slip with the order ends in the window. */
function endOfSlip(): number {
  const slip = document.querySelector('[data-slot="order-line"]')?.closest("section");
  if (slip === null || slip === undefined) throw new Error("the page has no slip");
  return boxOf(slip).bottom;
}
