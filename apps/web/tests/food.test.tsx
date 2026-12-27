import type { Dish, DishSentence, Voice } from "@streetthai/content";
import { designTokens } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { beforeAll, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { DishScreen } from "../src/features/food/dish-screen.tsx";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { notEverything } from "../src/features/food/dish-words.ts";
import { FoodMenu } from "../src/features/food/food-menu.tsx";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { ThaiToShow } from "../src/components/thai-to-show.tsx";
import {
  expectAtRest,
  expectPhase,
  expectStandingOnEachSyllable,
  flight,
  mountPaths,
  mountScreen,
  sound,
  startLeaving,
  useRidePage,
} from "./ball-ride-harness.tsx";
import { longestDish, packDish, packDishes, worstCaseDish } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import type { MountedRoutes } from "./router-harness.tsx";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  focusIsInside,
  rgb,
  settle,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

const outOfScope = /allerg|safe|save|vegetarian|jee/i;
const sentences = packDishes().flatMap((dish) => Object.values(dish.sentences));

useRidePage();

beforeAll(async () => {
  await document.fonts.load(
    '400 54px "Noto Sans Thai Looped"',
    sentences.map(({ thai }) => thai).join(""),
  );
});

test("/food lists every loaded dish and each row opens /food/$slug", async () => {
  const dishes = [packDish("khao-soi"), worstCaseDish()];
  const { router } = mountFood(dishes, "/food");

  await expect.element(page.getByRole("heading", { level: 1, name: "Food" })).toBeVisible();
  const rows = page.getByRole("main").getByRole("link");
  await expect.element(rows.first()).toBeVisible();
  expect(rows.elements().map((row) => row.getAttribute("href"))).toEqual(
    dishes.map(({ slug }) => `/food/${slug}`),
  );

  expect(document.body.textContent).toContain(notEverything);
  await page.getByRole("link", { name: "Khao soi" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "Khao soi" })).toBeVisible();
  expect(router.state.location.pathname).toBe("/food/khao-soi");

  await page.getByRole("link", { name: "Back to Food" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Food" })).toBeVisible();
});

test.each(["light", "dark"] as const)(
  "in %s, every row of /food fits 360px at double text size",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(2);
    mountFood([packDish("massaman-curry"), worstCaseDish()], "/food");
    const main = page.getByRole("main");
    await expect.element(main).toBeVisible();
    const kinds = page.getByRole("navigation", { name: "Kinds of food" }).element();
    for (const part of main.element().querySelectorAll("header, section")) {
      expectNoHorizontalOverflow(part);
    }
    expect(boxOf(kinds).right, "the kinds scroll sideways").toBeLessThanOrEqual(360);
    expectTargets(main.element());
    expectReadable(main.element());
  },
);

test("with the keyboard a kind leads to its dishes, also where every dish is a stop for Tab", async () => {
  const dishes = ["khao-man-gai", "khao-soi", "mango-sticky-rice", "thai-iced-tea"].map(packDish);
  mountFood(dishes, "/food");
  const sweets = page.getByRole("button", { name: "Sweets" });
  await expect.element(sweets).toBeVisible();
  sweets.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("heading", { level: 2, name: "Sweets" })).toHaveFocus();
  await userEvent.tab();
  await expect.element(page.getByRole("link", { name: "Mango sticky rice" })).toHaveFocus();
});

test("a phone shows three dishes before the first scroll", async () => {
  await page.viewport(390, 844);
  mountFood(packDishes(), "/food");
  const third = page.getByRole("main").getByRole("link").nth(2);
  await expect.element(third).toBeVisible();
  const plate = third.element().querySelector(".menu-plate");
  if (plate === null) throw new Error("the third dish has no plate");
  expect(boxOf(plate).bottom).toBeLessThan(844 - 88);
});

test("a choice by taste shows only the dishes that suit, with their taste and the warning under them", async () => {
  mountFood(packDishes(), "/food");
  await tasteButton("Not spicy").click();
  await tasteButton("Not fried").click();
  const title = page.getByRole("heading", { level: 2 });
  await expect.element(title).toHaveTextContent("Not spicy and not fried: 8 dishes");
  expect(chosenPlates()).toHaveLength(8);
  await expect
    .element(page.getByRole("link", { name: "Khao kha moo" }))
    .toHaveAccessibleDescription(
      /^not spicy · rich · slightly sweet Spicy side sauce Stewed pork leg/i,
    );
  const warning = page.getByText(notEverything);
  await expect.element(warning).toBeVisible();
  const lowest = Math.max(...chosenPlates().map((plate) => boxOf(plate).bottom));
  expect(boxOf(warning.element()).top).toBeGreaterThan(lowest);
  expect(page.getByRole("navigation", { name: "Kinds of food" }).elements()).toEqual([]);
  await tasteButton("Spicy").click();
  await expect.element(tasteButton("Not spicy")).toHaveAttribute("aria-pressed", "false");
  await expect.element(title).toHaveTextContent("Spicy and not fried: 6 dishes");
});

test("after a press on Not spicy the dishes with nothing hot beside them stand first", async () => {
  mountFood(packDishes(), "/food");
  await tasteButton("Not spicy").click();
  const title = page.getByRole("heading", { level: 2, name: /^Not spicy: \d+ dishes$/ });
  await expect.element(title).toBeVisible();
  const hot = chosenPlates().map((dish) =>
    /Spicy side sauce|beside it|Often peppery/.test(dish.textContent),
  );
  expect(hot).toEqual(hot.toSorted((one, other) => Number(one) - Number(other)));
  expect(new Set(hot).size).toBe(2);
});

test.each([
  [
    ["Not spicy"],
    "because they are a little spicy:",
    ["Khao soi", "Massaman curry", "Tom kha gai", "Pad pak boong", "Kana moo krob"],
  ],
  [
    ["Spicy"],
    "because they are only a little spicy:",
    ["Khao soi", "Massaman curry", "Tom kha gai", "Pad pak boong", "Kana moo krob"],
  ],
  [
    ["Not spicy", "Not fried"],
    "because they are a little spicy:",
    ["Massaman curry", "Tom kha gai"],
  ],
])("after %j the line under the list names what else suits", async (choices, reason, names) => {
  mountFood(packDishes(), "/food");
  for (const choice of choices) await tasteButton(choice).click();
  const list = page.getByRole("list", { name: `Not in this list, ${reason}` });
  await expect.element(list).toBeVisible();
  const named = list.getByRole("link").elements();
  expect(named.map(({ textContent }) => textContent).toSorted()).toEqual(names.toSorted());
  const shown = chosenPlates().map((dish) => dish.getAttribute("href"));
  expect(named.filter((link) => shown.includes(link.getAttribute("href")))).toEqual([]);
});

test("without a choice about spicy no line says that a dish is missing", async () => {
  mountFood(packDishes(), "/food");
  await expect.element(tasteButton("Not fried")).toBeVisible();
  expect(page.getByText(/^Not in this list/).elements()).toEqual([]);
  await tasteButton("Not fried").click();
  await expect.element(page.getByText("Not fried: 16 dishes")).toBeVisible();
  expect(page.getByText(/^Not in this list/).elements()).toEqual([]);
});

test("a name in the line opens its dish, and the way back leads to the same choice", async () => {
  const { router } = mountFood(packDishes(), "/food");
  await tasteButton("Not spicy").click();
  await page.getByRole("link", { name: "Tom kha gai" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Tom kha gai" })).toBeVisible();
  router.history.back();
  await expect.element(tasteButton("Not spicy")).toHaveAttribute("aria-pressed", "true");
});

test("a mild dish with something hot beside it or on it stands under Not spicy, and says so", async () => {
  mountFood(packDishes(), "/food");
  await tasteButton("Not spicy").click();
  await expect
    .element(page.getByRole("link", { name: "Pad Thai" }))
    .toHaveAccessibleDescription(/^not spicy · sweet and sour Chili powder beside it/i);
  await expect
    .element(page.getByRole("link", { name: "Rad na" }))
    .toHaveAccessibleDescription(/^not spicy · thick gravy Often peppery/i);
  await expect
    .element(page.getByRole("link", { name: "Hoi tod" }))
    .toHaveAccessibleDescription(/^not spicy · fried until crisp Spicy side sauce Often peppery/i);
});

test("the choices stay in sight down the list, and another choice starts the list again", async () => {
  await page.viewport(390, 844);
  mountFood(packDishes(), "/food");
  await tasteButton("Not spicy").click();
  await expect
    .element(page.getByRole("link", { name: "Sai krok Isan" }))
    .toHaveAccessibleDescription(/Hot chilies beside it/);
  window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
  expect(window.scrollY).toBeGreaterThan(600);
  expect(boxOf(tasteButton("Not spicy").element()).top).toBeGreaterThanOrEqual(0);
  await tasteButton("Spicy").click();
  const title = page.getByRole("heading", { level: 2 });
  await expect.element(title).toHaveTextContent("Spicy: 9 dishes");
  const first = page.getByRole("main").getByRole("listitem").first();
  await expect.element(first.getByRole("link", { name: "Som tam" })).toBeVisible();
  const { bottom } = boxOf(tasteButton("Spicy").element());
  const { top } = boxOf(title.element());
  expect(top).toBeGreaterThan(bottom);
  expect(top).toBeLessThan(200);
});

test("the choice is still there after a look at a dish, and Show all dishes takes it back", async () => {
  const { router } = mountFood(packDishes(), "/food");
  await tasteButton("Spicy").click();
  await page.getByRole("link", { name: "Som tam" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Som tam" })).toBeVisible();
  router.history.back();
  await expect.element(tasteButton("Spicy")).toHaveAttribute("aria-pressed", "true");
  await expect
    .element(page.getByRole("heading", { level: 2 }))
    .toHaveTextContent("Spicy: 9 dishes");
  await page.getByRole("button", { name: "Show all dishes" }).click();
  await expect.element(tasteButton("Spicy")).toHaveFocus();
  await expect.element(tasteButton("Spicy")).toHaveAttribute("aria-pressed", "false");
  expect(page.getByRole("main").getByRole("link").elements()).toHaveLength(packDishes().length);
});

test("everything that can be hot says so in the whole menu, also to a screen reader", async () => {
  mountFood(packDishes(), "/food");
  await expect
    .element(page.getByRole("link", { name: "Som tam" }))
    .toHaveAccessibleDescription(/^very spicy/i);
  await expect
    .element(page.getByRole("link", { name: "Khao soi" }))
    .toHaveAccessibleDescription(/^a little spicy/i);
  await expect
    .element(page.getByRole("link", { name: "Pad Thai" }))
    .toHaveAccessibleDescription(/^chili powder beside it stir-fried/i);
  await expect
    .element(page.getByRole("link", { name: "Joke" }))
    .toHaveAccessibleDescription(/^often peppery/i);
  await expect
    .element(page.getByRole("link", { name: "Khao man gai" }))
    .toHaveAccessibleDescription(/^spicy side sauce poached chicken/i);
  await expect
    .element(page.getByRole("link", { name: "Moo ping" }))
    .toHaveAccessibleDescription(/^grilled pork/i);
});

test.each([320, 375, 390])(
  "the choices and the chosen dishes fit a phone of %i px",
  async (width) => {
    await page.viewport(width, 667);
    mountFood(packDishes(), "/food");
    await tasteButton("Not spicy").click();
    await tasteButton("Not fried").click();
    await expect.element(page.getByRole("heading", { level: 2 })).toBeVisible();
    expectNoHorizontalOverflow(page.getByRole("main").element());
    expectReadable(page.getByRole("main").element());
    const middles = ["Not spicy", "Spicy", "Not fried"].map((name) => {
      const { top, bottom } = boxOf(tasteButton(name).element());
      return Math.round((top + bottom) / 2);
    });
    expect(middles).toEqual(middles.map(() => middles[0]));
  },
);

test("/food says so when no dishes are loaded", async () => {
  mountFood([], "/food");

  await expect.element(page.getByText("No dishes yet.")).toBeVisible();
  expect(page.getByRole("list").elements()).toEqual([]);
});

test("the dish page shows the name, the polite word, the strokes, Show the vendor and Play, and nothing out of scope", async () => {
  const dish = longestDish();
  mountDish(dish);

  await expect.element(page.getByRole("heading", { level: 1, name: dish.name })).toBeVisible();
  await expect.element(page.getByText("AI voice")).toBeVisible();
  const main = page.getByRole("main").element();
  expectStrokes(dish.sentences.male);
  expect(controlNames(main)).toEqual([
    "Back to Food",
    "kráp",
    "kâ",
    "Slower",
    "Show the vendor",
    "Play your order",
  ]);
  const inThai = [...main.querySelectorAll('[lang="th"]')];
  expect(inThai.map(({ className }) => className)).toEqual(["sr-only"]);

  await openVendor();
  const vendor = page.getByRole("dialog").element();
  expect(controlNames(vendor)).toEqual(["Close", "Play it out loudAI voice"]);
  for (const screen of [main, vendor]) {
    const besideTheWarning = screen.textContent.split(notEverything);
    expect(besideTheWarning, "the warning stands there once, word for word").toHaveLength(2);
    expect(besideTheWarning.join(" ")).not.toMatch(outOfScope);
    expect(screen.querySelector("img, [role=img]")).toBeNull();
  }
});

test("the polite word switches to that voice's own stored sentence and clip", async () => {
  const dish = longestDish();
  const { audio } = mountDish(dish);
  const choice = page.getByRole("group", { name: "Your polite word" });
  const ka = choice.getByRole("button", { name: "kâ" });
  const play = page.getByRole("button", { name: "Play your order" });
  await expect
    .element(choice.getByRole("button", { name: "kráp" }))
    .toHaveAttribute("aria-pressed", "true");
  await play.click();

  await ka.click();

  await expect.element(ka).toHaveAttribute("aria-pressed", "true");
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  expect(audio.stops).toBe(1);
  expectStrokes(dish.sentences.female);
  await play.click();
  expect(audio.started).toEqual([dish.sentences.male.clip?.url, dish.sentences.female.clip?.url]);
  await openVendor();
  expect(vendorThai().textContent).toBe(dish.sentences.female.thai);
});

test("two stored sentences that share no words are each shown whole, and without a clip there is no Play", async () => {
  const dish = worstCaseDish();
  mountDish(dish);
  await expect.element(page.getByRole("button", { name: "Show the vendor" })).toBeVisible();
  expectStrokes(dish.sentences.male);
  await page.getByRole("button", { name: "ká" }).click();
  await expect.element(page.getByRole("button", { name: "ká", pressed: true })).toBeVisible();
  expectStrokes(dish.sentences.female);
  expect(page.getByRole("button", { name: /Play/ }).elements()).toEqual([]);

  await openVendor();
  expect(vendorThai().textContent).toBe(dish.sentences.female.thai);
  expect(page.getByRole("button", { name: /Play/ }).elements()).toEqual([]);
});

test("Play is the ball that rides the strokes of the order and comes home", async () => {
  const motion = new FakeRideMotion();
  const dish = longestDish();
  const { audio } = mountDish(dish, motion);
  const play = page.getByRole("button", { name: "Play your order" });
  await startLeaving({ audio, motion, line: dish.sentences.male, tap: () => play.click() });
  await expect.element(play).toHaveAttribute("data-ball", "away");

  audio.finish();
  await expectPhase("returning");
  motion.advance();
  motion.advance(flight);
  await expect.element(play).toHaveAttribute("data-ball", "home");
});

test("with reduced motion the ball stands on each syllable of the order and is home at once", async () => {
  const motion = new FakeRideMotion(true);
  const dish = packDish("khao-soi");
  const { audio } = mountDish(dish, motion);
  const play = page.getByRole("button", { name: "Play your order" });
  const playing = { audio, motion, line: dish.sentences.male };
  await play.click();
  await expectPhase("waiting");
  sound(playing);
  await expectStandingOnEachSyllable(playing);

  await play.click();
  await expectPhase("home");
  motion.advance();
  expectAtRest(motion);
  expect(audio.stops).toBe(1);
});

test("Show the vendor fills the screen with the stored Thai, plays it, keeps the focus and returns to the dish", async () => {
  const dish = longestDish();
  const { audio } = mountDish(dish);
  await openVendor();
  const vendor = page.getByRole("dialog", { name: "Show the vendor" });
  const { top, left, width, height } = boxOf(vendor.element());
  expect([top, left, width, height]).toEqual([0, 0, window.innerWidth, window.innerHeight]);
  expect(vendorThai().textContent).toBe(dish.sentences.male.thai);
  expect(vendorThai().lang).toBe("th");
  await expect.poll(focusIsInside).toBe(true);

  await vendor.getByRole("button", { name: /^Play it out loud/ }).click();
  expect(audio.started).toEqual([dish.sentences.male.clip?.url]);
  const stop = vendor.getByRole("button", { name: /^Stop/ });
  await expect.element(stop).toBeVisible();
  await stop.click();
  expect(audio.stops).toBe(1);
  await expect.element(vendor.getByRole("button", { name: /^Play it out loud/ })).toBeVisible();

  await vendor.getByRole("button", { name: "Close" }).click();
  await expect.element(vendor).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Show the vendor" })).toHaveFocus();
  await expect.element(page.getByRole("heading", { level: 1, name: dish.name })).toBeVisible();

  await userEvent.keyboard("{Enter}");
  await expect.element(vendor).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(vendor).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Show the vendor" })).toHaveFocus();
});

describe.each(["light", "dark"] as const)("in %s, the longest sentence at 360px", (theme) => {
  test.each([1, 2])("at zoom %s both screens hold, also when the clip fails", async (zoom) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(zoom);
    const dish = longestDish();
    const { audio } = mountDish(dish);
    await page.getByRole("button", { name: "Play your order" }).click();
    audio.fail(new ClipPlaybackError("offline"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);

    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    const footer = main.querySelector('[data-slot="screen-footer"]');
    if (footer === null) throw new Error("the dish page has no footer");
    expectNoOverlap([...footer.querySelectorAll("button, [role=alert]")]);
    expect(boxOf(footer).bottom).toBeCloseTo(window.innerHeight, 0);
    window.scrollTo(0, document.documentElement.scrollHeight);
    const choice = page.getByRole("group", { name: "Your polite word" }).element();
    expect(boxOf(choice).bottom).toBeLessThanOrEqual(boxOf(footer).top);

    await openVendor();
    const vendor = page.getByRole("dialog").element();
    await expect.element(page.getByRole("dialog").getByRole("alert")).toBeVisible();
    expectNoHorizontalOverflow(vendor);
    expectTargets(vendor);
    expectReadable(vendor);
    const words = vendor.querySelector('[data-slot="vendor-words"]');
    if (words === null) throw new Error("the vendor screen has no words");
    expect(boxOf(words).height).toBeGreaterThan(window.innerHeight * 0.25);
    expect(boxOf(vendorThai()).top).toBeGreaterThanOrEqual(boxOf(words).top);
    const moreBelow = page.getByText("More below");
    const isCovered = boxOf(vendorThai()).bottom > boxOf(words).bottom;
    expect(isCovered).toBe(zoom === 2);
    await expect.poll(() => moreBelow.elements().length, { interval: 4 }).toBe(isCovered ? 1 : 0);

    words.scrollTo(0, words.scrollHeight);
    await expect.element(moreBelow).not.toBeInTheDocument();
    expect(boxOf(vendorThai()).bottom).toBeLessThanOrEqual(boxOf(words).bottom);
    expect(paintedSize(vendorThai(), zoom)).toBeGreaterThanOrEqual(48);
  });
});

test.each([
  { width: 360, zoom: 1, brokenDishes: [] },
  { width: 360, zoom: 2, brokenDishes: [] },
  { width: 320, zoom: 1, brokenDishes: ["mango-sticky-rice"] },
])(
  "at $width px and zoom $zoom every dish sentence is at least 48px and breaks inside a word only when it is too wide",
  async ({ width, zoom, brokenDishes }) => {
    await page.viewport(width, 740);
    await zoomText(zoom);
    const row = width - 24;
    mountScreen(() => (
      <main style={{ width: row / zoom }}>
        {[...sentences, ...Object.values(worstCaseDish().sentences)].map((sentence) => (
          <ThaiToShow key={sentence.thai} line={sentence} />
        ))}
      </main>
    ));
    await expect.element(page.getByRole("main")).toBeVisible();
    const shown = [...document.querySelectorAll<HTMLElement>('[data-slot="thai-to-show"]')];
    expect(shown).toHaveLength(sentences.length + 2);
    expectNoHorizontalOverflow(page.getByRole("main").element());

    const broken = new Set<string>();
    for (const [index, { thai, syllables }] of sentences.entries()) {
      const element = shown[index];
      if (element === undefined) throw new Error(`${thai} is not shown`);
      expect(element.textContent).toBe(thai);
      expect(paintedSize(element, zoom), `${thai}`).toBeGreaterThanOrEqual(48);
      const words = [...element.children];
      expect(words, `${thai}`).toHaveLength(syllables.filter(({ joinsNext }) => !joinsNext).length);
      for (const word of words) {
        const pieces = [...word.querySelectorAll("span")];
        for (const piece of pieces) expect(rowsOf(piece), `${piece.textContent}`).toBe(1);
        if (rowsOf(word) === 1) continue;
        broken.add(thai);
        expect(paintedSize(element, zoom)).toBe(48);
        const whole = pieces.reduce((sum, piece) => sum + boxOf(piece).width, 0);
        expect(whole, `${word.textContent}`).toBeGreaterThan(row);
      }
    }
    expect([...broken]).toEqual(
      brokenDishes
        .map(packDish)
        .flatMap((dish) => Object.values(dish.sentences).map(({ thai }) => thai)),
    );
  },
);

test.each(["light", "dark"] as const)(
  "in %s, Show the vendor is the only ink button of the dish page, and Play of the vendor screen",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    mountDish(longestDish());
    await expect.element(page.getByRole("button", { name: "Play your order" })).toBeVisible();
    const { primary, card } = designTokens[theme].color;
    expect(inkButtons(page.getByRole("main").element(), primary)).toEqual(["Show the vendor"]);
    const play = page.getByRole("button", { name: "Play your order" }).element();
    expect(getComputedStyle(play).backgroundColor).toBe(rgb(card));

    await openVendor();
    expect(inkButtons(page.getByRole("dialog").element(), primary)).toEqual([
      "Play it out loudAI voice",
    ]);
  },
);

interface MountedDish extends MountedRoutes {
  audio: FakeAudioPlayer;
}

function mountFood(
  dishes: readonly Dish[],
  initialPath: string,
  motion?: FakeRideMotion,
): MountedDish {
  const audio = new FakeAudioPlayer();
  const memory = createStageMemory();
  const slower = createSlowerStore();
  const routes = mountPaths({
    initialPath,
    routes: [
      {
        path: "/food",
        component: () => <FoodMenu dishes={dishes} memory={memory} />,
      },
      {
        path: "/food/$slug",
        component: function DishRoute() {
          const { slug } = useParams({ strict: false });
          const [voice, setVoice] = useState<Voice>("male");
          const dish = dishes.find((candidate) => candidate.slug === slug);
          return dish === undefined ? null : (
            <DishScreen
              dish={dish}
              audio={audio}
              slower={slower}
              voice={voice}
              onVoiceChange={setVoice}
              motion={motion}
            />
          );
        },
      },
    ],
  });
  return { ...routes, audio };
}

function tasteButton(name: string) {
  return page.getByRole("button", { name, exact: true });
}

function mountDish(dish: Dish, motion?: FakeRideMotion): MountedDish {
  return mountFood([dish], `/food/${dish.slug}`, motion);
}

async function openVendor(): Promise<void> {
  await page.getByRole("button", { name: "Show the vendor" }).click();
  const vendor = page.getByRole("dialog", { name: "Show the vendor" });
  await expect.element(vendor).toBeVisible();
  await settle(vendor.element());
}

function vendorThai(): HTMLElement {
  const thai = document.querySelector<HTMLElement>('[role="dialog"] [data-slot="thai-to-show"]');
  if (thai === null) throw new Error("no Thai is shown to the vendor");
  return thai;
}

function inkButtons(container: Element, ink: string): (string | null)[] {
  return [...container.querySelectorAll("a, button")]
    .filter((control) => getComputedStyle(control).backgroundColor === rgb(ink))
    .map((control) => control.getAttribute("aria-label") ?? control.textContent);
}

function rowsOf(element: Element): number {
  const text = document.createRange();
  text.selectNodeContents(element);
  return new Set([...text.getClientRects()].map(({ top }) => Math.round(top))).size;
}

function paintedSize(element: Element, zoom: number): number {
  return Number.parseFloat(getComputedStyle(element).fontSize) * zoom;
}

function controlNames(container: Element): (string | null)[] {
  return [...container.querySelectorAll("a, button")].map(
    (control) => control.getAttribute("aria-label") ?? control.textContent,
  );
}

function expectStrokes({ syllables }: DishSentence): void {
  const shown = [...document.querySelectorAll<HTMLElement>("main [data-tone]")];
  expect(shown.map((syllable) => syllable.dataset["tone"])).toEqual(
    syllables.map(({ tone }) => tone),
  );
  const texts = shown.map((syllable) => syllable.firstElementChild);
  expect(texts.map((text) => text?.textContent)).toEqual(
    syllables.map(({ soundSpelling }) => soundSpelling),
  );
  expect(texts.map((text) => text?.childElementCount === 1)).toEqual(
    syllables.map(({ joinsNext }) => joinsNext),
  );
}

function chosenPlates(): readonly Element[] {
  return [...document.querySelectorAll("main a[data-dish]")];
}
