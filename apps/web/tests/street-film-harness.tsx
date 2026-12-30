import { beforeEach, expect } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import { loadStreetFilm, type StreetFilm } from "../src/features/landing/street/street-film.ts";
import type { LandingPageProps } from "../src/features/landing/landing-page.tsx";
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
  readonly started: readonly number[];
  readonly before: Look;
  readonly after: Look;
}

export const parts = ["h1", ".say .tone-line", ".lead", ".start", ".note", ".logo"];

/** Waits until the film runs, however slow the machine is that loads it. */
export async function mountFilm(
  props: Pick<LandingPageProps, "remembered"> = {},
  beforeStart: (landing: HTMLElement) => void = () => undefined,
): Promise<MountedFilm> {
  const { promise, resolve, reject } =
    Promise.withResolvers<Omit<MountedFilm, "audio" | "started">>();
  const { audio, started } = mountLanding({
    ...props,
    loadFilm: async () => {
      const startFilm = await loadStreetFilm();
      return (options) => {
        try {
          const { page: landing } = options;
          beforeStart(landing);
          const before = lookOf(landing);
          const film = startFilm(options);
          resolve({ film, landing, before, after: lookOf(landing) });
          return film;
        } catch (error) {
          reject(error);
          throw error;
        }
      };
    },
  });
  const mounted = await promise;
  await new Promise<void>((next) => setTimeout(next));
  return { ...mounted, audio, started };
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

/** The parts of the moon that lie on the title or leave the window, at the last stop of the lights on a phone. */
export function moonInTheWay(landing: HTMLElement): readonly Element[] {
  const title = landing.querySelector("#street-lights h2");
  if (title === null) throw new Error("The lights have no title.");
  const words = document.createRange();
  words.selectNodeContents(title);
  const rows = [...words.getClientRects()];
  const moons = [...landing.querySelectorAll('[data-id="street-night-moon"] path')].filter(
    (moon) => strengthOf(moon.closest(".plate") ?? moon) > 0.5 && boxOf(moon).width > 0,
  );
  if (rows.length < 2 || moons.length === 0) throw new Error("There is no moon beside the title.");
  return moons.filter((moon) => {
    const { left, right, bottom } = moon.getBoundingClientRect();
    return right >= window.innerWidth || rows.some((row) => row.right >= left && row.top <= bottom);
  });
}

/** The lamps and the wire that run through the logo. */
export function lampsOverLogo(landing: HTMLElement): readonly Element[] {
  const logo = landing.querySelector("#street-bar .logo");
  if (logo === null) throw new Error("The bar has no logo.");
  const drawings = [...landing.querySelectorAll('g.light, [data-id="street-night-lights"] > path')];
  if (drawings.length < 25) throw new Error("The street has no string of lights.");
  return drawings.filter((one) => strengthOf(one) > 0 && meets(boxOf(one), boxOf(logo)));
}
