import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import { loadStreetFilm, type StreetFilm } from "../src/features/landing/street/street-film.ts";
import { mountLanding, street, useLandingStyles } from "./landing-harness.tsx";
import { boxOf, type Box, type PageSize } from "./screen-checks.ts";

useLandingStyles();

beforeEach(async () => {
  await page.viewport(390, 844);
  window.scrollTo({ top: 0, behavior: "instant" });
});

const windows: readonly PageSize[] = [
  [390, 844],
  [390, 664],
  [844, 390],
  [1440, 900],
];

test.for(windows)("in a window of %i by %i the film takes over without a jump", async (size) => {
  await page.viewport(...size);
  const { before, after } = await mountFilm();
  expect(Object.keys(before.boxes)).toHaveLength(parts.length);
  for (const [part, box] of Object.entries(before.boxes))
    for (const side of ["left", "top", "width", "height"] as const) {
      const moved = Math.abs((after.boxes[part]?.[side] ?? Number.NaN) - box[side]);
      expect(moved, `${part} ${side}`).toBeLessThan(1);
    }
});

test("the film gives the page back as it was, also when it starts in the middle", async () => {
  const { film, before, landing } = await mountFilm();
  film.goTo("near");
  film.end();
  expect(writtenOf(landing)).toBe(before.html);
  expect(document.adoptedStyleSheets).toHaveLength(0);
});

test("the keys go from scene to scene, and every button of a scene can be hit with a finger", async () => {
  const { landing } = await mountFilm();
  const small = new Set<string>();
  for (const scene of [
    "glass",
    "app",
    "stall",
    "ride",
    "driver",
    "tone",
    "door",
    "lights",
    "end",
  ]) {
    await goTo(scene, landing);
    for (const button of landing.querySelectorAll("a, button, .handle"))
      if (isInPicture(button) && reachOf(button) < (button.matches(closeTogether) ? 24 : 44))
        small.add(button.getAttribute("aria-label") ?? button.textContent);
  }
  expect([...small]).toEqual([]);
});

test("a tap says the line of its scene, and the polite word says it with the other voice", async () => {
  const { landing, audio } = await mountFilm();
  const { order, percent, stop, near } = street?.lines ?? {};
  await goTo("app", landing);
  await inScene("app").getByRole("button", { name: "Hear “Less sweet, please.”" }).click();
  await goTo("stall", landing);
  await inScene("stall").getByRole("button", { name: /^Hear/ }).click();
  await goTo("ride", landing);
  await inScene("ride").getByRole("button", { name: /^Hear/ }).click();
  await goTo("tone", landing);
  await inScene("tone").getByRole("button", { name: "Hear glâi, near" }).click();
  expect(audio.started).toEqual([order, percent, stop, near].map((line) => line?.said.clip.url));
  await expect.poll(() => wordInPicture(landing)).toBe("glâi");
  window.scrollTo({ top: 0, behavior: "instant" });
  await inScene("glass").getByRole("button", { name: "Say the polite word for women" }).click();
  expect(audio.started.at(-1)).toBe(order?.other?.clip.url);
});

test("whoever pulls the ball down turns far into near", async () => {
  const { landing } = await mountFilm();
  await goTo("tone", landing);
  expect(wordInPicture(landing)).toBe("glai");
  const [stage = landing, ball = landing] = landing.querySelectorAll("#street-stage, .handle");
  const { left, bottom } = boxOf(ball);
  await userEvent.dragAndDrop(ball, stage, { targetPosition: { x: left, y: bottom + 120 } });
  await expect.poll(() => wordInPicture(landing)).toBe("glâi");
});

test("the Tab key brings the scene of a button into the picture", async () => {
  const { landing } = await mountFilm();
  await userEvent.keyboard("{Tab}");
  const swap = landing.querySelector<HTMLElement>("#street-swap");
  swap?.focus();
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-door"]);
  expect(document.activeElement).toBe(swap);
});

interface Look {
  readonly html: string;
  readonly boxes: Readonly<Record<string, Box>>;
}

interface MountedFilm {
  readonly film: StreetFilm;
  readonly landing: HTMLElement;
  readonly audio: FakeAudioPlayer;
  readonly before: Look;
  readonly after: Look;
}

const closeTogether = ".bulb, .over-picture";

const parts = ["h1", ".say .tone-line", ".lead", ".start", ".note", ".logo"];

async function mountFilm(): Promise<MountedFilm> {
  const looks: Look[] = [];
  let film: StreetFilm | undefined;
  let landing: HTMLElement | undefined;
  const { audio } = mountLanding({
    loadFilm: async () => {
      const startFilm = await loadStreetFilm();
      return (options) => {
        landing = options.page;
        looks.push(lookOf(landing));
        film = startFilm(options);
        looks.push(lookOf(landing));
        return film;
      };
    },
  });
  await expect.poll(() => looks.length).toBe(2);
  const [before, after] = looks;
  if (film === undefined || landing === undefined || before === undefined || after === undefined)
    throw new Error("the film did not start");
  return { film, landing, audio, before, after };
}

function lookOf(landing: HTMLElement): Look {
  const boxes = parts.flatMap((part) => {
    const element = landing.querySelector(part);
    return element === null ? [] : [[part, boxOf(element)] as const];
  });
  return { html: writtenOf(landing), boxes: Object.fromEntries(boxes) };
}

function writtenOf(landing: HTMLElement): string {
  return landing.outerHTML.replaceAll(/ (?:style|class)=""/g, "");
}

async function goTo(scene: string, landing: HTMLElement): Promise<void> {
  const buttons = [...landing.querySelectorAll(`#street-${scene} :is(a, button)`)];
  for (let presses = 0; presses < 15; presses++) {
    if (buttons.some(isInPicture)) return;
    await userEvent.keyboard("{PageDown}");
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }
  throw new Error(`no key leads to ${scene}`);
}

function wordInPicture(landing: HTMLElement): string | undefined {
  const words = [...landing.querySelectorAll(":is(.far-word, .near-word)")];
  const shown = words.filter((word) => word.checkVisibility({ visibilityProperty: true }));
  return shown.map((word) => word.textContent).join(" and ");
}

function inScene(name: string) {
  return page.elementLocator(document.querySelector(`#street-${name}`) ?? document.body);
}

function scenesInPicture(landing: HTMLElement): readonly string[] {
  return [...landing.querySelectorAll(".scene:not(.is-gone)")].map(({ id }) => id);
}

function isInPicture(button: Element): boolean {
  const { left, top, width, height } = boxOf(button);
  return hits(button, left + width / 2, top + height / 2);
}

function reachOf(button: Element): number {
  const { left, top, width, height } = boxOf(button);
  const [x, y] = [left + width / 2, top + height / 2];
  const steps = Array.from({ length: 23 }, (_, step) => step);
  const along = (at: (step: number) => readonly [number, number]) =>
    steps.findLast((step) => steps.slice(0, step + 1).every((one) => hits(button, ...at(one)))) ??
    0;
  const high = along((step) => [x, y - step]) + 1 + along((step) => [x, y + step]);
  const wide = along((step) => [x - step, y]) + 1 + along((step) => [x + step, y]);
  return Math.min(high, wide);
}

function hits(button: Element, x: number, y: number): boolean {
  return button.contains(document.elementFromPoint(x, y));
}
