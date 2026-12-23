import {
  createContentCatalog,
  packEntriesFrom,
  parseStudioPack,
  syllableAt,
  type PhraseCard,
  type Syllable,
} from "@streetthai/content";
import { designTokensCss, toneStrokePath, toneStrokePoint } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import thinSlicePack from "../../../src/content/packs/thin-slice.json";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { useClipPlayback } from "../src/audio/use-clip-playback.ts";
import { ToneSyllables } from "../src/components/tone-syllables.tsx";
import { PhraseCardScreen } from "../src/features/phrases/phrase-card-screen.tsx";
import { PriceDrillScreen } from "../src/features/price-drill/price-drill-screen.tsx";
import type { RideMotion } from "../src/ride/ride-motion.ts";
import { useBallRide } from "../src/ride/use-ball-ride.ts";
import globalCss from "../src/styles.css?inline";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { cardWithClip } from "./phrase-content.ts";
import { pricesWithClips } from "./price-content.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";

const catalog = createContentCatalog("internal", packEntriesFrom([parseStudioPack(thinSlicePack)]));
const phrases = await catalog.listPhrases();
const length = 4;
const flight = 340;
const growth = 140;
const mounted: MountedRoutes[] = [];

beforeAll(async () => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
  const spellings = phrases
    .flatMap(({ lines }) => Object.values(lines))
    .flatMap(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling));
  await document.fonts.load('600 48px "Noto Sans"', `${spellings.join(" ")} -`);
});

beforeEach(async () => {
  await page.viewport(360, 740);
});

afterEach(async () => {
  for (const routes of mounted.splice(0)) routes.unmount();
  document.documentElement.style.removeProperty("zoom");
  document.documentElement.classList.remove("dark");
  await page.viewport(414, 896);
});

test("the ring waits on the first stroke and the ball stays in Play until the clip sounds", async () => {
  const { audio, motion } = await mountCard(shortCard());
  expect(isShown("ring")).toBe(true);
  expectNear(centreOf(slot("ring")), strokePoint(0, 0));
  expect(isShown("ball")).toBe(false);

  await play().click();
  await expectPhase("waiting");
  motion.advance(500);
  audio.setClipTime({ position: 0, length });
  motion.advance(500);

  await expectPhase("waiting");
  expect(isShown("ring")).toBe(true);
  expect(isShown("ball")).toBe(false);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  await expect.element(play()).toHaveAttribute("data-ball", "home");

  audio.setClipTime({ position: 0.01, length });
  motion.advance();

  await expectPhase("leaving");
  expect(isShown("ring")).toBe(false);
  await expect.element(play()).toHaveAttribute("data-ball", "away");
  expect(widthOf(slot("ball"))).toBe(0);
  for (const time of [growth / 2, growth / 2]) {
    motion.advance(time);
    expectNear(centreOf(slot("ball")), strokePoint(0, startProgress(shortCard())));
  }
  await expectPhase("riding");
  expect(widthOf(slot("ball"))).toBeGreaterThan(0);
});

test.each(["light", "dark"] as const)(
  "in %s the ball rides every stroke where the player says the voice is, and goes home at the end",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const { audio, motion, syllables } = await mountCard(shortCard());
    await startRiding(audio, motion);

    for (let step = 0; step <= 60; step += 1) {
      const time = { position: 0.01 + (step / 60) * (length - 0.01), length };
      const moment = syllableAt(syllables, time);
      if (moment === undefined) throw new Error("the phrase has no syllables");
      audio.setClipTime(time);
      motion.advance();
      motion.advance(200);
      expectNear(centreOf(slot("ball")), strokePoint(moment.index, moment.progress));
      expect(fills()).toEqual(
        syllables.map(({ tone }, index) => {
          if (index > moment.index) return null;
          return toneStrokePath(tone, index === moment.index ? moment.progress : 1);
        }),
      );
    }
    expect(strokeOpacities()).toEqual(syllables.map(() => (theme === "dark" ? "0.56" : "0.75")));

    audio.finish();
    await expectPhase("returning");
    expect(strokeOpacities()).toEqual(syllables.map(() => "1"));
    await expect.element(play()).toHaveAttribute("aria-pressed", "false");
    motion.advance();
    motion.advance(flight - 1);
    expect(distance(centreOf(slot("ball")), centreOf(play().element()))).toBeLessThan(2);
    motion.advance(1);

    await expectPhase("home");
    expectAtRest(motion);
  },
);

describe("a second tap stops the clip and brings the ball home", () => {
  test("before the clip sounds", async () => {
    const { audio, motion } = await mountCard(shortCard());
    await play().click();
    await play().click();

    await expectPhase("home");
    expect(audio.stops).toBe(1);
    motion.advance();
    expectAtRest(motion);
  });

  test("while it grows on the first stroke: it shrinks away from there", async () => {
    const { audio, motion } = await mountCard(shortCard());
    await startLeaving(audio, motion);
    motion.advance(growth / 2);
    const turnedAt = centreOf(slot("ball"));

    await play().click();
    await expectPhase("returning");
    expect(audio.stops).toBe(1);
    motion.advance(16);
    expectNear(centreOf(slot("ball")), turnedAt);
    motion.advance(flight);

    await expectPhase("home");
    expectAtRest(motion);
  });

  test("on the strokes of the first row and of the last", async () => {
    const { audio, motion } = await mountCard(shortCard());
    for (const position of [0.5, length * 0.95]) {
      await startRiding(audio, motion);
      audio.setClipTime({ position, length });
      motion.advance();
      motion.advance(200);
      await play().click();
      await expectPhase("returning");
      motion.advance();
      motion.advance(flight);
      await expectPhase("home");
      motion.advance();
      expectAtRest(motion);
    }
    expect(audio.stops).toBe(2);
  });
});

test("a new tap wins while the ball is on its way home, and the ball shrinks there and starts again", async () => {
  const { audio, motion } = await mountCard(shortCard());
  await startRiding(audio, motion);
  audio.setClipTime({ position: length * 0.95, length });
  motion.advance();
  motion.advance(200);
  await play().click();
  await expectPhase("returning");
  motion.advance();
  motion.advance(60);
  const caughtAt = centreOf(slot("ball"));

  await play().click();
  expect(audio.started).toHaveLength(2);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  audio.setClipTime({ position: 0.01, length });
  motion.advance(1);
  await expectPhase("leaving");
  expect(distance(centreOf(slot("ball")), caughtAt)).toBeLessThan(4);
  motion.advance(growth);
  await expectPhase("riding");
  expectNear(centreOf(slot("ball")), strokePoint(0, startProgress(shortCard())));
});

test("the ball that lands while a new clip loads waits in Play", async () => {
  const { audio, motion } = await mountCard(shortCard());
  await startRiding(audio, motion);
  await play().click();
  await play().click();
  motion.advance();
  motion.advance(flight);

  await expectPhase("waiting");
  expect(isShown("ring")).toBe(true);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
});

test("taps faster than a render each count", async () => {
  const { audio, motion } = await mountCard(shortCard());
  const button = playButton();

  for (let tap = 0; tap < 5; tap += 1) button.click();
  expect([audio.started.length, audio.stops]).toEqual([3, 2]);
  await expectPhase("waiting");
  button.click();

  await expectPhase("home");
  expect(audio.stops).toBe(3);
  motion.advance();
  expectAtRest(motion);
});

describe("the ball never crosses a word and the words never move", () => {
  test.each([1, 1.5, 2])("at zoom %s, in every phrase of the pack", async (zoom) => {
    await zoomText(zoom);
    for (const card of phrases) {
      const { audio, motion, syllables, unmount } = await mountCard(card);
      window.scrollTo(0, document.documentElement.scrollHeight);
      playButton().click();
      await expectPhase("waiting");
      const words = wordBoxes();
      const layout = wordOffsets();
      audio.setClipTime({ position: 0.01, length });
      motion.advance();
      await expectPhase("leaving");
      const start = strokePoint(0, startProgress(card));
      for (let time = 0; time <= growth; time += 20) {
        expect(distance(centreOf(slot("ball")), start), `${card.id} at ${time}`).toBeLessThan(1);
        motion.advance(20);
      }
      await expectPhase("riding");
      const strokes = syllables.map((_, index) => strokePoints(index));
      const strays: string[] = [];
      for (const [index] of syllables.entries()) {
        const near = strokes.slice(Math.max(0, index - 1), index + 1).flat();
        const newRow = index > 0 && rowTop(index) !== rowTop(index - 1);
        audio.setClipTime(startOf(syllables, index));
        for (let time = 0; time <= 160; time += 20) {
          motion.advance(20);
          const ball = centreOf(slot("ball"));
          const gap = Math.min(...near.map((point) => distance(ball, point)));
          if (newRow && gap > 4 * zoom) strays.push(`${card.id} to row of ${index} at ${time}`);
        }
        expect(distance(centreOf(slot("ball")), strokePoint(index, 0.02))).toBeLessThan(8 * zoom);
      }
      expect(strays).toEqual([]);

      audio.finish();
      await expectPhase("returning");
      for (let time = 0; time < flight; time += 20) {
        motion.advance(20);
        if (time > 60) expectOffWords(words, `${card.id} flying home at ${time}`);
      }
      expect(wordOffsets()).toEqual(layout);
      unmount();
    }
  });
});

test("the ball stays on its stroke when the page scrolls or the phrase steps down a size", async () => {
  const card = phraseCard("order-holy-basil");
  await page.viewport(900, 500);
  const { audio, motion, syllables } = await mountCard(card);
  await startRiding(audio, motion);
  const time = { position: length * 0.4, length };
  audio.setClipTime(time);
  motion.advance();
  motion.advance(200);
  const wide = slot("tone-syllables").dataset["size"];

  await page.viewport(360, 500);
  await expect.poll(() => slot("tone-syllables").dataset["size"]).not.toBe(wide);
  window.scrollBy(0, 40);
  motion.advance();
  motion.advance(200);

  const moment = syllableAt(syllables, time);
  if (moment === undefined) throw new Error("the phrase has no syllables");
  expectNear(centreOf(slot("ball")), strokePoint(moment.index, moment.progress));
});

test("a row under the dock scrolls into view when the voice reaches it", async () => {
  await zoomText(2);
  const { audio, motion, syllables } = await mountCard(
    phraseCard("order-holy-basil"),
    new FakeRideMotion(true),
  );
  await play().click();
  for (const [index] of syllables.entries()) {
    audio.setClipTime(startOf(syllables, index));
    motion.advance(16);
    await expectPhase("riding");
    const ball = centreOf(slot("ball"));
    const dock = slot("screen-footer").getBoundingClientRect();
    expect(ball.y, `syllable ${index}`).toBeGreaterThan(0);
    expect(ball.y, `syllable ${index}`).toBeLessThan(dock.top);
  }
});

test("with reduced motion the ball stands on each syllable in turn and the stroke still fills", async () => {
  const motion = new FakeRideMotion(true);
  const { audio, syllables } = await mountCard(shortCard(), motion);
  await play().click();

  for (const [index, { tone }] of syllables.entries()) {
    for (const part of [0.1, 0.5, 0.9]) {
      const time = startOf(syllables, index, part);
      audio.setClipTime(time);
      motion.advance(16);
      await expectPhase("riding");
      expectNear(centreOf(slot("ball")), strokePoint(index, 0.5));
      expect(fills()[index]).toBe(
        toneStrokePath(tone, syllableAt(syllables, time)?.progress ?? Number.NaN),
      );
    }
  }
  await play().click();
  await expectPhase("home");
  motion.advance();
  expectAtRest(motion);
});

test("a learner whose device asks for reduced motion gets the standing ball", async () => {
  const audio = new FakeAudioPlayer();
  const { syllables } = await mountCard(shortCard(), undefined, audio);
  await play().click();
  audio.setClipTime(startOf(syllables, 1));

  await expectPhase("riding");
  await expect.poll(() => distance(centreOf(slot("ball")), strokePoint(1, 0.5))).toBeLessThan(1);
});

test("a clip that fails sends the ball home and shows the error line", async () => {
  const { audio, motion } = await mountCard(shortCard());
  await startRiding(audio, motion);
  audio.fail(new ClipPlaybackError(audio.started[0] ?? ""));

  await expectPhase("returning");
  await expect.element(page.getByRole("alert")).toBeVisible();
  motion.advance();
  motion.advance(flight);
  await expectPhase("home");
  expectAtRest(motion);

  await play().click();
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  audio.fail(new ClipPlaybackError(audio.started[0] ?? ""));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await expectPhase("home");
});

test("without a clip the strokes show and there is no Play, ring or ball", async () => {
  await mountCard(cardWithClip("female"));

  expect(document.querySelectorAll('[data-slot="tone-stroke"]').length).toBeGreaterThan(0);
  await expect.element(play()).not.toBeInTheDocument();
  expect(document.querySelector('[data-slot="ring"], [data-slot="ball"]')).toBeNull();
});

test("changing the voice mid-ride stops the clip and leaves no stray ball", async () => {
  const { audio, motion } = await mountCard(shortCard());
  await startRiding(audio, motion);

  await page.getByRole("button", { name: "Female" }).click();

  await expect.element(page.getByRole("button", { name: "Female", pressed: true })).toBeVisible();
  await expectPhase("home");
  expect(audio.stops).toBe(1);
  expectAtRest(motion);
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");

  await startRiding(audio, motion);
  expect(audio.started.at(-1)).toBe(shortCard().lines.female.clip?.url);
});

test("leaving the screen while the ball grows stops the clip and every frame", async () => {
  const { audio, motion } = await mountCard(shortCard());
  await startLeaving(audio, motion);
  motion.advance(100);

  await page.getByRole("link", { name: "Phrases" }).click();

  await expect.element(page.getByText("the list")).toBeVisible();
  expect(audio.stops).toBe(1);
  expect(motion.running).toBe(false);
  expect(document.querySelector('[data-slot="ball"]')).toBeNull();
});

test("a phrase without a Play button grows its ball on the first stroke and shrinks it away", async () => {
  const { syllables, clip } = shortCard().lines.male;
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  mountScreen(function Row() {
    const playback = useClipPlayback({ audio, url: clip?.url });
    const ride = useBallRide({ playback, syllables, motion });
    return (
      <button type="button" onClick={playback.toggle}>
        <ToneSyllables syllables={syllables} size="list" ride={ride} />
      </button>
    );
  });
  const row = page.getByRole("button");
  await row.click();
  await expectPhase("waiting");
  audio.setClipTime({ position: 0.01, length });
  motion.advance();
  motion.advance(70);
  await expectPhase("leaving");
  expect(distance(centreOf(slot("ball")), strokePoint(0, 0))).toBeLessThan(2);
  expect(widthOf(slot("ball"))).toBeLessThan(10);
  motion.advance(70);
  await expectPhase("riding");
  expect(widthOf(slot("ball"))).toBeCloseTo(18, 0);

  await row.click();
  await expectPhase("returning");
  motion.advance();
  motion.advance(140);
  await expectPhase("home");
  expectAtRest(motion);
});

test("in price practice Play is the new button and the ball never leaves it", async () => {
  const audio = new FakeAudioPlayer();
  mountScreen(() => <PriceDrillScreen prices={pricesWithClips()} audio={audio} />);
  await page.getByRole("button", { name: "Start" }).click();
  const replay = page.getByRole("button", { name: "Replay" });

  for (const [answered, width] of [
    [false, 92],
    [true, 60],
  ] as const) {
    if (answered) await page.getByRole("button", { name: "1000 baht" }).click();
    if (answered) await replay.click();
    audio.setClipTime({ position: 1, length });
    await expect.element(replay).toHaveAttribute("aria-pressed", "true");
    await expect.element(replay).toHaveAttribute("data-ball", "home");
    expect(widthOf(replay.element())).toBe(width);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
    expect(document.querySelector('[data-slot="ring"], [data-slot="ball"]')).toBeNull();
    await replay.click();
    await expect.element(replay).toHaveAttribute("aria-pressed", "false");
  }
});

interface MountedCard {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
  syllables: readonly Syllable[];
  unmount: () => void;
}

async function mountCard(
  card: PhraseCard,
  motion: FakeRideMotion | undefined = new FakeRideMotion(),
  audio = new FakeAudioPlayer(),
): Promise<MountedCard> {
  const injected: RideMotion | undefined = arguments.length === 3 ? undefined : motion;
  const routes = mountRoutes({
    initialPath: "/phrases/card",
    routes: [
      { path: "/phrases", component: () => <p>the list</p> },
      {
        path: "/phrases/$id",
        component: function Card() {
          useParams({ strict: false });
          return <PhraseCardScreen card={card} audio={audio} motion={injected} />;
        },
      },
    ],
  });
  mounted.push(routes);
  await expect
    .poll(() => document.querySelector('[data-slot="tone-syllables"]'), { interval: 4 })
    .not.toBeNull();
  return { audio, motion, syllables: card.lines.male.syllables, unmount: routes.unmount };
}

function mountScreen(component: () => React.ReactNode): void {
  mounted.push(mountRoutes({ initialPath: "/", routes: [{ path: "/", component }] }));
}

async function zoomText(zoom: number): Promise<void> {
  document.documentElement.style.setProperty("zoom", String(zoom));
  const { body } = document;
  await expect
    .poll(() => widthOf(body) / Number.parseFloat(getComputedStyle(body).width), { interval: 4 })
    .toBeCloseTo(zoom, 2);
  await expect.poll(() => Math.round(widthOf(body)), { interval: 4 }).toBe(window.innerWidth);
}

function phraseCard(id: string): PhraseCard {
  const card = phrases.find((phrase) => phrase.id === id);
  if (card === undefined) throw new Error(`the pack has no ${id}`);
  return card;
}

function shortCard(): PhraseCard {
  return phraseCard("less-spicy");
}

function play() {
  return page.getByRole("button", { name: "Play your line" });
}

function playButton(): HTMLButtonElement {
  const button = play().element();
  if (!(button instanceof HTMLButtonElement)) throw new Error("Play is not a button");
  return button;
}

async function startLeaving(audio: FakeAudioPlayer, motion: FakeRideMotion): Promise<void> {
  await play().click();
  await expectPhase("waiting");
  audio.setClipTime({ position: 0.01, length });
  motion.advance();
  await expectPhase("leaving");
}

async function startRiding(audio: FakeAudioPlayer, motion: FakeRideMotion): Promise<void> {
  await startLeaving(audio, motion);
  motion.advance(growth);
  await expectPhase("riding");
}

async function expectPhase(phase: string): Promise<void> {
  await expect.poll(() => slot("tone-syllables").dataset["ride"], { interval: 4 }).toBe(phase);
}

function expectAtRest(motion: FakeRideMotion): void {
  expect(isShown("ball")).toBe(false);
  expect(isShown("ring")).toBe(true);
  expect(motion.running).toBe(false);
  expect(document.querySelector('[data-ball="away"]')).toBeNull();
}

function startProgress({ lines }: PhraseCard): number {
  return syllableAt(lines.male.syllables, { position: 0.01, length })?.progress ?? Number.NaN;
}

function startOf(syllables: readonly Syllable[], index: number, part = 0.02) {
  const steps = 4000;
  for (let step = 1; step <= steps; step += 1) {
    const time = { position: (length * step) / steps, length };
    const moment = syllableAt(syllables, time);
    if (moment?.index === index && moment.progress >= part) return time;
  }
  throw new Error(`the clip never reaches syllable ${index}`);
}

function slot(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  if (element === null) throw new Error(`no ${name} is mounted`);
  return element;
}

function isShown(name: string): boolean {
  return slot(name).getClientRects().length > 0;
}

function fills(): (string | null)[] {
  return [...document.querySelectorAll('[data-slot="tone-fill"]')].map((path) =>
    path.getAttribute("d"),
  );
}

function strokeOpacities(): string[] {
  return [...document.querySelectorAll('[data-slot="tone-stroke"] path:first-child')].map(
    (path) => getComputedStyle(path).opacity,
  );
}

function syllableElements(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("[data-tone]")];
}

function rowTop(index: number): number {
  return syllableElements()[index]?.offsetTop ?? Number.NaN;
}

function wordOffsets(): number[][] {
  return syllableElements().map(({ offsetLeft, offsetTop, offsetWidth }) => [
    offsetLeft,
    offsetTop,
    offsetWidth,
  ]);
}

function wordBoxes(): DOMRect[] {
  return [...document.querySelectorAll('[data-slot="tone-syllable-text"]')].map((text) =>
    text.getBoundingClientRect(),
  );
}

interface Place {
  x: number;
  y: number;
}

function strokePoint(index: number, progress: number): Place {
  const syllable = syllableElements()[index];
  const stroke = syllable?.querySelector("svg");
  const tones = ["mid", "low", "falling", "high", "rising"] as const;
  const tone = tones.find((candidate) => candidate === syllable?.dataset["tone"]);
  if (stroke === undefined || stroke === null || tone === undefined) {
    throw new Error(`no stroke ${index}`);
  }
  const box = stroke.getBoundingClientRect();
  const { x, y } = toneStrokePoint(tone, progress);
  return { x: box.left + x * box.width, y: box.top + y * box.height };
}

function centreOf(element: Element): Place {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

function widthOf(element: Element): number {
  return element.getBoundingClientRect().width;
}

function distance(from: Place, to: Place): number {
  return Math.hypot(from.x - to.x, from.y - to.y);
}

function expectNear(place: Place, expected: Place): void {
  expect(distance(place, expected)).toBeLessThan(1);
}

function expectOffWords(words: readonly DOMRect[], moment: string): void {
  const { x, y } = centreOf(slot("ball"));
  const radius = widthOf(slot("ball")) / 2;
  for (const { left, right, top, bottom } of words) {
    const nearest = {
      x: Math.min(right, Math.max(left, x)),
      y: Math.min(bottom, Math.max(top, y)),
    };
    expect(distance({ x, y }, nearest), `${moment}`).toBeGreaterThan(radius * 0.8);
  }
}

function strokePoints(index: number): Place[] {
  return Array.from({ length: 51 }, (_, step) => strokePoint(index, step / 50));
}
