import { beforeEach, expect } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import { loadStreetFilm, type StreetFilm } from "../src/features/landing/street/street-film.ts";
import { mountLanding, useLandingStyles } from "./landing-harness.tsx";
import { boxOf, type Box } from "./screen-checks.ts";

/** Styles the page as the landing page is, and begins each test at the top of it on a phone. */
export function useStreetPage(): void {
  useLandingStyles();
  beforeEach(async () => {
    await page.viewport(390, 844);
    window.scrollTo({ top: 0, behavior: "instant" });
  });
}

export interface Look {
  readonly html: string;
  readonly boxes: Readonly<Record<string, Box>>;
}

export interface MountedFilm {
  readonly film: StreetFilm;
  readonly landing: HTMLElement;
  readonly audio: FakeAudioPlayer;
  readonly before: Look;
  readonly after: Look;
}

export const parts = ["h1", ".say .tone-line", ".lead", ".start", ".note", ".logo"];

export async function mountFilm(): Promise<MountedFilm> {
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

export function lookOf(landing: HTMLElement): Look {
  const boxes = parts.flatMap((part) => {
    const element = landing.querySelector(part);
    return element === null ? [] : [[part, boxOf(element)] as const];
  });
  return { html: writtenOf(landing), boxes: Object.fromEntries(boxes) };
}

export function writtenOf(landing: HTMLElement): string {
  const copy = document.createElement("div");
  copy.innerHTML = landing.outerHTML;
  copy.querySelector(".sound")?.remove();
  return copy.innerHTML.replaceAll(/ (?:style|class)=""/g, "");
}

export async function goTo(scene: string, landing: HTMLElement): Promise<void> {
  const buttons = [...landing.querySelectorAll(`#street-${scene} :is(a, button)`)];
  for (let presses = 0; presses < 15; presses++) {
    if (buttons.some(isInPicture)) return;
    await userEvent.keyboard("{PageDown}");
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }
  throw new Error(`no key leads to ${scene}`);
}

/** Puts the page at a scene at once. `goTo` walks there by key, so it stays where the way matters. */
export async function jumpTo(scene: SceneName, landing: HTMLElement): Promise<void> {
  const stops = [...landing.querySelectorAll<HTMLElement>(".stop")];
  const stop = scene === "end" ? stops.at(-1) : stops[scenesInOrder.indexOf(scene)];
  if (stop === undefined) throw new Error(`no stop for ${scene}`);
  window.scrollTo({ top: stop.offsetTop, behavior: "instant" });
  const shown = () => landing.querySelector<HTMLElement>("#street-bar")?.dataset["scene"];
  await expect.poll(shown, { interval: 16 }).toBe(scene);
}

const scenesInOrder = [
  "glass",
  "app",
  "stall",
  "ride",
  "driver",
  "far",
  "near",
  "door",
  "lights",
  "roof",
  "last-light",
] as const;

type SceneName = (typeof scenesInOrder)[number] | "end";

export function push(landing: HTMLElement, deltaY: number): void {
  const event = new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true });
  landing.querySelector("#street-stage")?.dispatchEvent(event);
}

export function inScene(name: string) {
  return page.elementLocator(document.querySelector(`#street-${name}`) ?? document.body);
}

export function scenesInPicture(landing: HTMLElement): readonly string[] {
  return [...landing.querySelectorAll(".scene:not(.is-gone)")].map(({ id }) => id);
}

export function isInPicture(button: Element): boolean {
  const { left, top, width, height } = boxOf(button);
  return hits(button, left + width / 2, top + height / 2);
}

export function hits(button: Element, x: number, y: number): boolean {
  return button.contains(document.elementFromPoint(x, y));
}

export function meets(one: Box, other: Box): boolean {
  return (
    one.left < other.left + other.width &&
    other.left < one.left + one.width &&
    one.top < other.top + other.height &&
    other.top < one.top + one.height
  );
}

export function strengthOf(words: Element): number {
  return Number(getComputedStyle(words).opacity);
}
