import { particles, voices, type Dish, type Voice } from "@streetthai/content";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { beforeEach, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { DishDesktop } from "../src/features/food/dish-desktop.tsx";
import { FoodMenu } from "../src/features/food/food-menu.tsx";
import { orderParts } from "../src/features/food/order-parts.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { packDish, packDishes, worstCaseDish } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import type { MountedRoutes } from "./router-harness.tsx";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
} from "./screen-checks.ts";

const dishes = packDishes();
const [first, second] = dishes;
if (first === undefined || second === undefined) throw new Error("the pack has no dishes");

useRidePage();

beforeEach(async () => {
  await page.viewport(1280, 800);
});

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

test("the menu shows every dish down three columns with the tune of the dish alone", async () => {
  mount("/food");
  await expect.element(page.getByRole("heading", { level: 1, name: "Food" })).toBeVisible();
  const links = menuLinks();
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    dishes.map(({ slug }) => `/food/${slug}`),
  );
  const lefts = links.map((link) => Math.round(link.getBoundingClientRect().left));
  expect(new Set(lefts).size).toBe(3);
  expect(new Set(lefts.slice(0, 10)).size).toBe(1);
  expect(links[0]?.querySelectorAll('[data-slot="dish-stroke"]')).toHaveLength(6);
});

test("the pointer on a dish makes its tune grow, and with reduced motion the ball is at the end at once", async () => {
  mount("/food");
  const link = menuLink("Pad Thai");
  const ball = () => link.element().querySelector('[data-slot="dish-ball"]');
  await menuLink("Som tam").hover();
  await expect.poll(ball).toBeNull();
  await link.hover();
  await expect.poll(ball).not.toBeNull();
  expect(ball()?.getAnimations()).toEqual([]);
  const tune = link.element().querySelector("svg") ?? document.body;
  await expect.poll(() => getComputedStyle(tune).scale).toBe("1.6");
  await menuLink("Som tam").hover();
  await expect.poll(ball).toBeNull();
});

test("the ball rides a dish once while the pointer rests on it, also when the focus moves", async () => {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "no-preference" }],
  });
  await cdp().send("Animation.setPlaybackRate", { playbackRate: 0 });
  try {
    mount("/food");
    const link = menuLink("Pad Thai");
    await menuLink("Som tam").hover();
    await link.hover();
    const ride = () =>
      link.element().querySelector('[data-slot="dish-ball"]')?.getAnimations().at(0);
    await expect.poll(ride).toBeDefined();
    const started = ride();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(ride()).toBe(started);
  } finally {
    await cdp().send("Animation.setPlaybackRate", { playbackRate: 1 });
    await cdp().send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
  }
});

test("the menu is one stop for Tab, the arrows move inside it and Enter opens the dish and plays it", async () => {
  const { audio, router } = mount("/food");
  await expect.element(menuLink(first.name)).toBeVisible();
  expect(menuLinks().filter(({ tabIndex }) => tabIndex === 0)).toHaveLength(1);
  await userEvent.tab();
  await expect.element(menuLink(first.name)).toHaveFocus();
  await userEvent.keyboard("{ArrowRight}{ArrowDown}{ArrowLeft}");
  await expect.element(menuLink(second.name)).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}{ArrowUp}");
  await expect.element(menuLink(first.name)).toHaveFocus();

  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.element(heading(second.name)).toBeVisible();
  expect(router.state.location.pathname).toBe(`/food/${second.slug}`);
  expect(audio.started).toEqual([second.sentences.male.clip?.url]);
  await expect.element(row(`${second.name}, open`)).toHaveFocus();
});

test("Escape goes back to the menu and the focus to the dish that was open", async () => {
  const { router } = mount(`/food/${first.slug}`);
  await expect.element(heading(first.name)).toBeVisible();
  await userEvent.keyboard("{ArrowDown}{Escape}");
  await expect.element(menuLink(second.name)).toHaveFocus();
  expect(router.state.location.pathname).toBe("/food");
});

test("a click opens another dish and plays it, and Down opens the next one silently", async () => {
  const { audio, router } = mount(`/food/${first.slug}`);
  await row("Som tam").click();
  await expect.element(heading("Som tam")).toBeVisible();
  expect(audio.started).toEqual([packDish("som-tam").sentences.male.clip?.url]);
  expect(router.history.length).toBe(2);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(heading("Pad Thai")).toBeVisible();
  expect(audio.started).toHaveLength(1);
  expect(router.history.length).toBe(2);
});

test("the polite word changes the order, its Thai and its clip, silently", async () => {
  const { audio, chosen } = mount(`/food/${first.slug}`);
  await page.getByRole("button", { name: "kâ", exact: true }).click();
  expect(chosen).toEqual(["female"]);
  await expect
    .element(page.getByRole("button", { name: /^In Thai/ }))
    .toHaveTextContent(`In Thai (for the vendor)${first.sentences.female.thai}`);
  expect(audio.started).toEqual([]);
  await userEvent.keyboard(" ");
  expect(audio.started).toEqual([first.sentences.female.clip?.url]);
});

test("Slower slows the order and Space still plays it", async () => {
  const { audio } = mount(`/food/${first.slug}`);
  await page.getByRole("button", { name: "Slower" }).click();
  await expect
    .element(page.getByRole("button", { name: "Slower" }))
    .toHaveAttribute("aria-pressed", "true");
  await userEvent.keyboard(" ");
  expect(audio.started).toHaveLength(1);
  await expect.element(play(first.name)).toHaveAttribute("aria-pressed", "true");
});

test("the button and the Thai card both show the vendor the order in two rows, and Escape closes only that", async () => {
  const { audio, router } = mount(`/food/${first.slug}`);
  const openers = [
    page.getByRole("button", { name: "Show the vendor" }),
    page.getByRole("button", { name: /^In Thai/ }),
  ];
  for (const opener of openers) {
    await opener.click();
    const vendor = page.getByRole("dialog", { name: first.name });
    await expect.element(vendor).toBeVisible();
    const thai = document.querySelector('[role="dialog"] [lang="th"]');
    expect(thai?.textContent).toBe(first.sentences.male.thai);
    expect([...(thai?.children ?? [])].map(({ textContent }) => textContent)).toEqual(
      orderParts(first.sentences.male).thaiRows,
    );
    await userEvent.keyboard("{Escape}");
    await expect.element(vendor).not.toBeInTheDocument();
    await expect.element(opener).toHaveFocus();
    expect(router.state.location.pathname).toBe(`/food/${first.slug}`);
  }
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

test.each([
  [1024, 768],
  [1280, 660],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
])(
  "at %ix%i the whole menu and every order fit, and Play keeps its place",
  async (width, height) => {
    await page.viewport(width, height);
    const menu = mount("/food");
    await expect.element(menuLink(first.name)).toBeVisible();
    const screen = page.getByRole("main").element();
    expect(screen.scrollHeight).toBeLessThanOrEqual(screen.clientHeight);
    expectNoHorizontalOverflow(screen);
    expectTargets(screen);
    menu.unmount();

    const places = new Set<number>();
    const { router } = mount(`/food/${first.slug}`);
    for (const { slug, name } of dishes) {
      await router.navigate({ to: `/food/${slug}`, replace: true });
      await expect.element(heading(name)).toBeVisible();
      const stage = document.querySelector("[data-ride-scroller]");
      if (stage === null) throw new Error("no stage");
      await expect.poll(() => stage.querySelector('[data-slot="stage-row"]')).not.toBeNull();
      expect(stage.scrollWidth, `${slug}`).toBeLessThanOrEqual(stage.clientWidth);
      expect(stage.scrollHeight, `${slug}`).toBeLessThanOrEqual(stage.clientHeight);
      places.add(play(name).element().getBoundingClientRect().top);
    }
    expect(places.size).toBe(1);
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

interface MountedFood extends MountedRoutes {
  audio: FakeAudioPlayer;
  /** Every polite word the switch saved. */
  chosen: Voice[];
}

function mount(initialPath: string, shown: readonly Dish[] = dishes): MountedFood {
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  const slower = createSlowerStore();
  const memory = createStageMemory();
  const chosen: Voice[] = [];

  function OpenDish() {
    const { slug } = useParams({ strict: false });
    const [voice, setVoice] = useState<Voice>("male");
    const dish = shown.find((candidate) => candidate.slug === slug);
    if (dish === undefined) return null;
    return (
      <DishDesktop
        dishes={shown}
        dish={dish}
        audio={audio}
        slower={slower}
        voice={voice}
        onVoiceChange={(next) => {
          chosen.push(next);
          setVoice(next);
        }}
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
        component: () => <FoodMenu dishes={shown} connection={undefined} memory={memory} />,
      },
      { path: "/food/$slug", component: OpenDish },
    ],
  });
  return { ...routes, audio, chosen };
}

function menuLinks(): HTMLAnchorElement[] {
  return [...document.querySelectorAll<HTMLAnchorElement>("main ul a")];
}

function menuLink(name: string) {
  return page.getByRole("list").getByRole("link", { name, exact: true });
}

function row(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function heading(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}

function play(name: string) {
  return page.getByRole("button", { name: `Play: ${name}`, exact: true });
}
