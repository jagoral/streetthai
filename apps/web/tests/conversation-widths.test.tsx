import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import type { Place } from "../src/features/conversation/conversation-places.ts";
import { useRidePage } from "./ball-ride-harness.tsx";
import { act } from "./build-up-harness.tsx";
import { ball, openConversation } from "./conversation-harness.tsx";
import { expectNoOverlap, expectTargets, expectUnderWords } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

useRidePage();

afterEach(resetZoom);

const rooms = [
  { width: 320, height: 568, zoom: 1 },
  { width: 320, height: 640, zoom: 2 },
  { width: 390, height: 844, zoom: 1 },
  { width: 600, height: 900, zoom: 1 },
  { width: 768, height: 1024, zoom: 1 },
  { width: 844, height: 390, zoom: 1 },
  { width: 1024, height: 640, zoom: 1 },
  { width: 1440, height: 900, zoom: 1 },
] as const;

const hardPlaces: readonly Place[] = [
  { part: "learn", key: "own-name" },
  { part: "learn", key: "ask-country" },
  { part: "learn", key: "ask-work" },
  { part: "learn", key: "nice" },
  { part: "lines" },
  { part: "talk", key: "own-work" },
];

const wholePlaces: readonly Place[] = [
  { part: "learn", key: "own-name" },
  { part: "learn", key: "own-country" },
  { part: "learn", key: "ask-work" },
  { part: "learn", key: "nice" },
  { part: "lines" },
  { part: "talk", key: "own-hello" },
  { part: "talk", key: "own-name" },
  { part: "talk", key: "own-work" },
];

const cases = rooms.flatMap((room) => hardPlaces.map((place) => ({ ...room, place })));

test.for(cases)(
  "nothing is cut or covered at $width x $height with text at $zoom: $place.part $place.key",
  async ({ width, height, zoom, place }) => {
    await page.viewport(width, height);
    if (zoom > 1) await zoomText(zoom);
    await openConversation(place, { choices: longChoices, isWide: width >= 1024 });
    if ("key" in place && place.key === "own-name") {
      await act(() =>
        document.querySelector<HTMLElement>('[aria-label="Next, without playing"]')?.click(),
      );
    }
    const main = document.querySelector("main");
    if (main === null) throw new Error("the page has no main part");
    expectTextInside(main);
    expectTargets(main);
    const apart = 'section [data-glide$="-letters"], h1, header, [data-slot="key-caption"]';
    expectNoOverlap([...main.querySelectorAll(apart)]);
    const { x } = ball();
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(width);
  },
);

test.for([
  { width: 390, height: 664 },
  { width: 375, height: 553 },
  { width: 320, height: 568 },
])("Play is in sight under a long line at $width x $height", async ({ width, height }) => {
  await page.viewport(width, height);
  await openConversation({ part: "learn", key: "nice" });
  const { bottom } =
    document.querySelector('[aria-label="Play"]')?.getBoundingClientRect() ?? new DOMRect();
  expect(bottom).toBeGreaterThan(0);
  expect(bottom).toBeLessThanOrEqual(height);
});

const usualPhones = [
  { width: 390, height: 740 },
  { width: 375, height: 667 },
  { width: 390, height: 664 },
].flatMap((phone) =>
  (["own-country", "own-work", "nice"] as const).flatMap((key) =>
    (["learn", "talk"] as const).map((part) => ({ ...phone, place: { part, key } })),
  ),
);

test.for(usualPhones)(
  "the player covers nothing at $width x $height: $place.part $place.key",
  async ({ width, height, place }) => {
    await page.viewport(width, height);
    await openConversation(place, { choices: { country: "from-uk", occupation: "work-online" } });
    const bottom = document.querySelector("main section")?.getBoundingClientRect().bottom;
    const player = document.querySelector('[data-slot="conversation-player"]');
    expect(bottom).toBeLessThanOrEqual(player?.getBoundingClientRect().top ?? 0);
  },
);

const desktops = [
  { width: 1024, height: 600 },
  { width: 1280, height: 633 },
  { width: 1280, height: 720 },
  { width: 1413, height: 763 },
  { width: 1440, height: 800 },
].flatMap((window) => wholePlaces.map((place) => ({ ...window, place })));

test.for(desktops)(
  "a desktop of $width x $height shows the whole page: $place.part $place.key",
  async ({ width, height, place }) => {
    await page.viewport(width, height);
    await openConversation(place, {
      choices: { country: "from-uk", occupation: "work-online" },
      isWide: true,
    });
    const next = document.querySelector<HTMLElement>('[aria-label="Next, without playing"]');
    if (place.part === "learn") await act(() => next?.click());
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(height);
    const line = document.querySelector('[data-slot="conversation-line"]');
    const tops = [...(line?.querySelectorAll<HTMLElement>("[data-word]") ?? [])].map(
      ({ style }) => style.top,
    );
    expect(new Set(tops).size).toBe(1);
  },
);

test("the meanings stand under the middle of their words, as on a phrase page", async () => {
  await page.viewport(390, 844);
  await openConversation({ part: "learn", key: "ask-country" });
  const line = document.querySelector('[data-slot="conversation-line"]') ?? document.body;
  const meanings = [...line.querySelectorAll('[data-glide$="-meaning"] > span')];
  expect(meanings.length).toBeGreaterThan(2);
  expectUnderWords(line, meanings);
});

test("on the smallest desktop the countries stand in one row", async () => {
  await page.viewport(1024, 768);
  await openConversation({ part: "learn", key: "ask-country" }, { isWide: true });
  const tops = [...document.querySelectorAll('[role="group"] button')].map(
    (one) => one.getBoundingClientRect().top,
  );
  expect([tops.length, new Set(tops).size]).toEqual([10, 1]);
});

test("the name field fits a narrow page with large text", async () => {
  await page.viewport(320, 640);
  await zoomText(2);
  await openConversation({ part: "learn", key: "own-name" });
  for (const name of ["Next, without playing", "Write your name"]) {
    await act(() =>
      [...document.querySelectorAll("button")]
        .find((one) => (one.ariaLabel ?? one.textContent) === name)
        ?.click(),
    );
  }
  const form = document.querySelector("form");
  expect(form).not.toBeNull();
  if (form === null) return;
  expectTextInside(form);
  expectTargets(form);
});

test.for([
  "Wolfeschlegelsteinhausenbergerdorff-Abc",
  "عبد الرحمن بن عبد العزيز",
  "Анна-Мария Александровна",
  "👩‍👩‍👧‍👦👩‍👩‍👧‍👦👩‍👩‍👧‍👦",
  "J",
])("a name like %s fits on a small phone", async (name) => {
  await page.viewport(320, 640);
  await openConversation({ part: "talk", key: "ask-name" }, { choices: { name } });
  const main = document.querySelector("main");
  expect(main?.textContent).toContain(name);
  if (main !== null) expectTextInside(main);
});

/** Every letter that can be seen stands inside the page, and the page does not scroll sideways. */
function expectTextInside(main: Element): void {
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  const outside: string[] = [];
  const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  while (texts.nextNode() !== null) {
    const { currentNode } = texts;
    if (currentNode.parentElement?.closest(".sr-only")) continue;
    const range = document.createRange();
    range.selectNodeContents(currentNode);
    const { left, right } = range.getBoundingClientRect();
    if (left < 0 || right > window.innerWidth)
      outside.push(`${currentNode.textContent}: ${left} to ${right}`);
  }
  expect(outside).toEqual([]);
}

const longChoices = {
  name: "Maximiliana Konstantynopolitańczykiewicz",
  country: "from-germany",
  occupation: "on-holiday",
};
