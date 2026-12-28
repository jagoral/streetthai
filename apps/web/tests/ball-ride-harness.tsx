import { allPhrases } from "./all-phrases.ts";
import { resetZoom } from "./zoom-text.ts";
import {
  syllableAt,
  type ClipTiming,
  type TopicPhrase,
  type PhraseLine,
  type SpokenLine,
  type SyllableMoment,
} from "@streetthai/content";
import { designTokensCss, toneStrokePoint, tones } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeAll, beforeEach, expect } from "vitest";
import { page } from "vitest/browser";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import type { RideMotion } from "../src/ride/ride-motion.ts";
import globalCss from "../src/styles.css?inline";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenCatalog, frozenPack } from "./frozen-pack.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { pageReady } from "./page-changed.ts";
import { PhraseCardPage } from "./phrase-card-page.tsx";
import { mountRoutes, type MountedRoutes, type MountRoutesOptions } from "./router-harness.tsx";
import type { PageSize } from "./screen-checks.ts";

export const phrases = await allPhrases(frozenCatalog);
export const firstSound = 0.01;
export const running = 0.05;
export const flight = 340;
export const growth = 140;
/** Seconds a hop or a move to a new row takes. */
export const hop = 0.14;
const mounted: MountedRoutes[] = [];

/** Loads the styles and fonts, and clears the page after each test. Call it once per test file. */
export function useRidePage(size: PageSize = [360, 740]): void {
  beforeAll(async () => {
    const style = document.createElement("style");
    style.textContent = `${designTokensCss}${globalCss}`;
    document.head.append(style);
    const lines = [
      ...phrases.flatMap((card) => Object.values(card.lines)),
      ...frozenPack.dishes.flatMap(({ sentences }) => Object.values(sentences)),
    ];
    const spellings = lines.flatMap(({ syllables }) =>
      syllables.map(({ soundSpelling }) => soundSpelling),
    );
    await Promise.all([
      document.fonts.load('600 48px "Noto Sans"', `${spellings.join(" ")} -`),
      ...[400, 500, 600].map((weight) => document.fonts.load(`${weight} 16px "Schibsted Grotesk"`)),
    ]);
  });

  beforeEach(async () => {
    await page.viewport(...size);
  });

  afterEach(async () => {
    for (const routes of mounted.splice(0)) routes.unmount();
    await resetZoom();
    document.documentElement.classList.remove("dark");
  });
}

export interface MountedCard {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
  line: PhraseLine;
  /** Puts another phrase on the open card at once, as a swipe does, and returns its line. */
  change: (card: TopicPhrase) => PhraseLine;
}

export async function mountCard(
  card: TopicPhrase,
  motion: FakeRideMotion | undefined = new FakeRideMotion(),
  audio = new FakeAudioPlayer(),
): Promise<MountedCard> {
  const injected: RideMotion | undefined = arguments.length === 3 ? undefined : motion;
  const slowerStore = createSlowerStore();
  let open: ((card: TopicPhrase) => void) | undefined;
  const routes = mountRoutes({
    initialPath: "/phrases/card",
    routes: [
      { path: "/topics/$id", component: () => <p>the list</p> },
      {
        path: "/phrases/$id",
        component: function Card() {
          useParams({ strict: false });
          const [shown, setShown] = useState(card);
          open = setShown;
          return (
            <PhraseCardPage card={shown} audio={audio} slower={slowerStore} motion={injected} />
          );
        },
      },
    ],
  });
  mounted.push(routes);
  await pageReady(() => document.querySelector('[data-slot="tone-syllables"]') !== null);
  slot("tone-syllables");
  const change = (next: TopicPhrase) => {
    flushSync(() => open?.(next));
    return next.lines.male;
  };
  return { audio, motion, line: card.lines.male, change };
}

export function mountScreen(component: () => React.ReactNode): void {
  mountPaths({ initialPath: "/", routes: [{ path: "/", component }] });
}

/** Mounts several screens at once, and unmounts them after the test. */
export function mountPaths(options: MountRoutesOptions): MountedRoutes {
  const routes = mountRoutes(options);
  mounted.push(routes);
  return routes;
}

export function phraseCard(id: string): TopicPhrase {
  const card = phrases.find((phrase) => phrase.id === id);
  if (card === undefined) throw new Error(`the pack has no ${id}`);
  return card;
}

export function shortCard(): TopicPhrase {
  return phraseCard("less-spicy");
}

export function play() {
  return page.getByRole("button", { name: "Play your line" });
}

export function slower() {
  return page.getByRole("button", { name: "Slower" });
}

export function playButton(): HTMLButtonElement {
  const button = play().element();
  if (!(button instanceof HTMLButtonElement)) throw new Error("Play is not a button");
  return button;
}

export interface Playing {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
  line: SpokenLine;
  /** Starts the line. Without it Play of the Phrase Card does. */
  tap?: () => Promise<void>;
}

export interface PlayingTo extends Playing {
  position: number;
}

export async function startLeaving(playing: Playing): Promise<void> {
  await (playing.tap ?? (() => play().click()))();
  await expectPhase("waiting");
  sound(playing);
  await expectPhase("leaving");
}

export async function startRiding(playing: Playing): Promise<void> {
  await startLeaving(playing);
  playTo({ ...playing, position: running + growth / 1000 });
  await expectPhase("riding");
}

/** The clip starts to sound, and its clock starts to run. */
export function sound({ audio, motion, line }: Playing): void {
  const { length } = timingOf(line);
  for (const position of [firstSound, running]) {
    audio.setClipTime({ position, length });
    motion.advance(((running - firstSound) * 1000) / audio.speed);
  }
}

/** The clip plays on to `position` at its own speed, with a frame at least every 20 ms of it. */
export function playTo({ audio, motion, line, position }: PlayingTo): void {
  const { length } = timingOf(line);
  const from = audio.clipTime()?.position ?? 0;
  const frames = Math.ceil((position - from) / 0.02 - 1e-6);
  for (let frame = 1; frame <= frames; frame += 1) {
    audio.setClipTime({ position: from + ((position - from) * frame) / frames, length });
    motion.advance(((position - from) * 1000) / frames / audio.speed);
  }
}

export function timingOf({ clip }: SpokenLine): ClipTiming {
  if (clip?.timing === undefined) throw new Error("the clip has no timing");
  return clip.timing;
}

export function momentAt(line: SpokenLine, position: number): SyllableMoment {
  const moment = syllableAt(line, { position, length: timingOf(line).length });
  if (moment === undefined) throw new Error("the phrase has no syllables");
  return moment;
}

export function pointAt(line: SpokenLine, position: number): Place {
  const { index, progress } = momentAt(line, position);
  return strokePoint(index, progress);
}

function filledWidth(index: number): number {
  const path = syllableElements()[index]?.querySelector<SVGPathElement>('[data-slot="tone-fill"]');
  return path?.getBBox().width ?? Number.NaN;
}

export async function expectPhase(phase: string): Promise<void> {
  const isPhase = () => onlyPhraseWithBall()?.dataset["ride"] === phase;
  await pageReady(isPhase);
  if (isPhase()) return;
  await expect.poll(() => onlyPhraseWithBall()?.dataset["ride"], { interval: 4 }).toBe(phase);
}

/** With reduced motion: the ball stands in the middle of each stroke while the stroke fills. */
export async function expectStandingOnEachSyllable(playing: Playing): Promise<void> {
  const { starts, ends } = timingOf(playing.line);
  for (const [index, start] of starts.entries()) {
    let last = -1;
    for (const part of [0.2, 0.5, 0.9]) {
      const position = start + part * ((ends[index] ?? start) - start);
      playTo({ ...playing, position });
      await expectPhase("riding");
      expectNear(centreOf(slot("ball")), strokePoint(index, 0.5));
      expect(filledWidth(index)).toBeGreaterThan(last);
      last = filledWidth(index);
    }
  }
}

export function expectAtRest(motion: FakeRideMotion): void {
  expect(isShown("ball")).toBe(false);
  expect(isShown("ring")).toBe(true);
  expect(motion.running).toBe(false);
  expect(document.querySelector('[data-ball="away"]')).toBeNull();
}

export function slot(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  if (element === null) throw new Error(`no ${name} is mounted`);
  return element;
}

export function isShown(name: string): boolean {
  return slot(name).getClientRects().length > 0;
}

export function fills(): (string | null)[] {
  return [...document.querySelectorAll('[data-slot="tone-fill"]')].map((path) =>
    path.getAttribute("d"),
  );
}

export function paintedSyllables() {
  return syllableElements().map((syllable) => {
    const styleOf = (selector: string) => {
      const element = syllable.querySelector(selector);
      if (element === null) throw new Error(`a syllable has no ${selector}`);
      return getComputedStyle(element);
    };
    const word = styleOf('[data-slot="tone-syllable-text"]');
    return {
      word: word.color,
      wordOpacity: word.opacity,
      stroke: styleOf('[data-slot="tone-stroke"] path:first-child').stroke,
      fill: styleOf('[data-slot="tone-fill"]').stroke,
    };
  });
}

export function strokeOpacities(): string[] {
  return [...document.querySelectorAll('[data-slot="tone-stroke"] path:first-child')].map(
    (path) => getComputedStyle(path).opacity,
  );
}

export function syllableElements(): HTMLElement[] {
  return [...(onlyPhraseWithBall() ?? document).querySelectorAll<HTMLElement>("[data-tone]")];
}

function onlyPhraseWithBall(): HTMLElement | null {
  return document.querySelector<HTMLElement>("[data-ride]");
}

export function rowTop(index: number): number {
  return syllableElements()[index]?.offsetTop ?? Number.NaN;
}

export function wordOffsets(): number[][] {
  return syllableElements().map(({ offsetLeft, offsetTop, offsetWidth }) => [
    offsetLeft,
    offsetTop,
    offsetWidth,
  ]);
}

export function wordBoxes(): DOMRect[] {
  return [...document.querySelectorAll('[data-slot="tone-syllable-text"]')].map((text) =>
    text.getBoundingClientRect(),
  );
}

/**
 * Puts the last row above the dock at once. The page glides there in real time while the voice of a test is
 * faster, so without this a slow machine still has the row behind Play when the ball flies home.
 */
export function showLastRow(): void {
  const row = syllableElements().at(-1)?.getBoundingClientRect().bottom ?? 0;
  const dock = slot("screen-footer").getBoundingClientRect().top;
  window.scrollBy({ top: Math.max(0, row - dock), behavior: "instant" });
}

export interface Place {
  x: number;
  y: number;
}

export function strokePoint(index: number, progress: number): Place {
  return strokeAt(index)(progress);
}

export function centreOf(element: Element): Place {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

export function widthOf(element: Element): number {
  return element.getBoundingClientRect().width;
}

export function distance(from: Place, to: Place): number {
  return Math.hypot(from.x - to.x, from.y - to.y);
}

export function expectNear(place: Place, expected: Place, within = 1): void {
  expect(distance(place, expected)).toBeLessThan(within);
}

/** Names the words that the ball covers right now. */
export function wordsUnderBall(words: readonly DOMRect[], ball: HTMLElement): number[] {
  const { left, top, width, height } = ball.getBoundingClientRect();
  const centre = { x: left + width / 2, y: top + height / 2 };
  return words.flatMap((word, index) => {
    const nearest = {
      x: Math.min(word.right, Math.max(word.left, centre.x)),
      y: Math.min(word.bottom, Math.max(word.top, centre.y)),
    };
    return distance(centre, nearest) > (width / 2) * 0.8 ? [] : [index];
  });
}

export function strokePoints(index: number): Place[] {
  const place = strokeAt(index);
  return Array.from({ length: 51 }, (_, step) => place(step / 50));
}

function strokeAt(index: number): (progress: number) => Place {
  const syllable = syllableElements()[index];
  const stroke = syllable?.querySelector("svg");
  const tone = tones.find((candidate) => candidate === syllable?.dataset["tone"]);
  if (stroke === undefined || stroke === null || tone === undefined) {
    throw new Error(`no stroke ${index}`);
  }
  const box = stroke.getBoundingClientRect();
  return (progress) => {
    const { x, y } = toneStrokePoint(tone, progress);
    return { x: box.left + x * box.width, y: box.top + y * box.height };
  };
}
