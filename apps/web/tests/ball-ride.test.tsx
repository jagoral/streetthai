import {
  createContentCatalog,
  packEntriesFrom,
  parseStudioPack,
  syllableAt,
  type ClipTiming,
  type PhraseCard,
  type PhraseLine,
  type SyllableMoment,
} from "@streetthai/content";
import {
  designTokens,
  designTokensCss,
  toneStrokePath,
  toneStrokePoint,
  tones,
} from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import thinSlicePack from "../../../src/content/packs/thin-slice.json";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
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
const firstSound = 0.01;
const running = 0.05;
const flight = 340;
const growth = 140;
/** Seconds a hop or a move to a new row takes. */
const hop = 0.14;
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
  const { audio, motion, line } = await mountCard(shortCard());
  expect(isShown("ring")).toBe(true);
  expectNear(centreOf(slot("ring")), strokePoint(0, 0));
  expect(isShown("ball")).toBe(false);

  await play().click();
  await expectPhase("waiting");
  motion.advance(500);
  const { length } = timingOf(line);
  for (const position of [0, firstSound, firstSound + 0.01]) {
    audio.setClipTime({ position, length });
    motion.advance(500);
    motion.advance(500);
  }

  await expectPhase("waiting");
  expect(isShown("ring")).toBe(true);
  expect(isShown("ball")).toBe(false);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  await expect.element(play()).toHaveAttribute("data-ball", "home");

  audio.setClipTime({ position: running, length });
  motion.advance();

  await expectPhase("leaving");
  expect(isShown("ring")).toBe(false);
  await expect.element(play()).toHaveAttribute("data-ball", "away");
  expect(widthOf(slot("ball"))).toBe(0);
  for (const step of [1, 2]) {
    const position = running + (step * growth) / 2000;
    playTo({ audio, motion, line, position });
    expectNear(centreOf(slot("ball")), pointAt(line, position));
  }
  await expectPhase("riding");
  expect(widthOf(slot("ball"))).toBeGreaterThan(0);
});

test.each(["light", "dark"] as const)(
  "in %s the ball rides every stroke where the player says the voice is, and goes home at the end",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const { audio, motion, line } = await mountCard(shortCard());
    const { syllables } = line;
    const { length } = timingOf(line);
    await startRiding({ audio, motion, line });

    for (let position = 0.205; position < length; position += 0.04) {
      playTo({ audio, motion, line, position });
      const moment = momentAt(line, position);
      if (position > (timingOf(line).starts[moment.index] ?? 0) + hop) {
        expectNear(centreOf(slot("ball")), pointAt(line, position));
      }
      const filled = fills().flatMap((path) => (path === null ? [] : [path]));
      expect(filled).toHaveLength(moment.index + 1);
      expect(filled.slice(0, -1)).toEqual(
        syllables.slice(0, moment.index).map(({ tone }) => toneStrokePath(tone, 1)),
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

test.each(["light", "dark"] as const)(
  "in %s every word, stroke and fill keeps its tone's colour at rest, while it plays and after a failure",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const { audio, motion, line } = await mountCard(phraseCard("order-holy-basil"));
    expect(new Set(line.syllables.map(({ tone }) => tone)).size).toBe(tones.length);
    const toneColours = line.syllables.map(({ tone }) => {
      const colour = rgb(designTokens[theme].tone[tone]);
      return { word: colour, wordOpacity: "1", stroke: colour, fill: colour };
    });
    expect(paintedSyllables()).toEqual(toneColours);

    await play().click();
    await expectPhase("waiting");
    expect(paintedSyllables()).toEqual(toneColours);

    sound({ audio, motion, line });
    const { starts, ends } = timingOf(line);
    for (const [index, start] of starts.entries()) {
      const position = Math.max(running + 0.01, (start + (ends[index] ?? start)) / 2);
      playTo({ audio, motion, line, position });
      if (index > 0) await expectPhase("riding");
      expect(fills().filter((path) => path !== null)).toHaveLength(index + 1);
      expect(paintedSyllables(), `voice on syllable ${index}`).toEqual(toneColours);
    }

    audio.fail(new ClipPlaybackError(line.clip?.url ?? ""));
    await expect.element(page.getByRole("alert")).toBeVisible();
    await expectPhase("returning");
    expect(paintedSyllables()).toEqual(toneColours);
    motion.advance();
    motion.advance(flight);
    await expectPhase("home");
    expect(paintedSyllables()).toEqual(toneColours);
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
    const { audio, motion, line } = await mountCard(shortCard());
    await startLeaving({ audio, motion, line });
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
    const { audio, motion, line } = await mountCard(shortCard());
    for (const position of [0.3, 1.5]) {
      await startRiding({ audio, motion, line });
      playTo({ audio, motion, line, position });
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
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
  playTo({ audio, motion, line, position: 1.5 });
  await play().click();
  await expectPhase("returning");
  motion.advance();
  motion.advance(60);

  await play().click();
  expect(audio.started).toHaveLength(2);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  const { length } = timingOf(line);
  audio.setClipTime({ position: firstSound, length });
  motion.advance(1);
  const caughtAt = centreOf(slot("ball"));
  audio.setClipTime({ position: running, length });
  motion.advance(1);
  await expectPhase("leaving");
  expect(distance(centreOf(slot("ball")), caughtAt)).toBeLessThan(4);
  const landing = running + growth / 1000;
  playTo({ audio, motion, line, position: landing });
  await expectPhase("riding");
  expectNear(centreOf(slot("ball")), pointAt(line, landing));
});

test("the ball that lands while a new clip loads waits in Play", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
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
      const { audio, motion, line, unmount } = await mountCard(card);
      window.scrollTo(0, document.documentElement.scrollHeight);
      playButton().click();
      await expectPhase("waiting");
      const words = wordBoxes();
      const layout = wordOffsets();
      sound({ audio, motion, line });
      await expectPhase("leaving");
      const strokes = line.syllables.map((_, index) => strokePoints(index));
      const { starts, length } = timingOf(line);
      const strays: string[] = [];
      for (let position = running; position < length; position += 0.02) {
        playTo({ audio, motion, line, position });
        const { index } = momentAt(line, position);
        const near = strokes.slice(Math.max(0, index - 1), index + 1).flat();
        const newRow = index > 0 && rowTop(index) !== rowTop(index - 1);
        const landed = position > (starts[index] ?? 0) + hop;
        const ball = centreOf(slot("ball"));
        const gap = Math.min(...near.map((point) => distance(ball, point)));
        if ((newRow || landed) && gap > 4 * zoom) {
          strays.push(`${card.id} on ${index} at ${position.toFixed(2)}`);
        }
      }
      await expectPhase("riding");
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
  const { audio, motion, line } = await mountCard(card);
  await startRiding({ audio, motion, line });
  playTo({ audio, motion, line, position: 1.5 });
  const wide = slot("tone-syllables").dataset["size"];

  await page.viewport(360, 500);
  await expect.poll(() => slot("tone-syllables").dataset["size"]).not.toBe(wide);
  window.scrollBy(0, 40);
  playTo({ audio, motion, line, position: 1.55 });

  expectNear(centreOf(slot("ball")), pointAt(line, 1.55));
});

test("a row under the dock scrolls into view when the voice reaches it", async () => {
  await zoomText(2);
  const { audio, motion, line } = await mountCard(
    phraseCard("order-holy-basil"),
    new FakeRideMotion(true),
  );
  await play().click();
  sound({ audio, motion, line });
  for (const [index, start] of timingOf(line).starts.entries()) {
    playTo({ audio, motion, line, position: start + 0.02 });
    await expectPhase("riding");
    const ball = centreOf(slot("ball"));
    const dock = slot("screen-footer").getBoundingClientRect();
    expect(ball.y, `syllable ${index}`).toBeGreaterThan(0);
    expect(ball.y, `syllable ${index}`).toBeLessThan(dock.top);
  }
});

test("with reduced motion the ball stands on each syllable in turn and the stroke still fills", async () => {
  const motion = new FakeRideMotion(true);
  const { audio, line } = await mountCard(shortCard(), motion);
  await play().click();
  sound({ audio, motion, line });

  const { starts, ends } = timingOf(line);
  for (const [index, start] of starts.entries()) {
    let last = -1;
    for (const part of [0.2, 0.5, 0.9]) {
      const position = start + part * ((ends[index] ?? start) - start);
      playTo({ audio, motion, line, position });
      await expectPhase("riding");
      expectNear(centreOf(slot("ball")), strokePoint(index, 0.5));
      expect(filledWidth(index)).toBeGreaterThan(last);
      last = filledWidth(index);
    }
  }
  await play().click();
  await expectPhase("home");
  motion.advance();
  expectAtRest(motion);
});

test("a learner whose device asks for reduced motion gets the standing ball", async () => {
  const audio = new FakeAudioPlayer();
  const { line } = await mountCard(shortCard(), undefined, audio);
  const { starts, length } = timingOf(line);
  const target = (starts[1] ?? 0) + 0.02;
  await play().click();
  let position = firstSound;
  await expect
    .poll(
      () => {
        audio.setClipTime({ position, length });
        position = Math.min(target, position + 0.02);
        return slot("tone-syllables").dataset["ride"];
      },
      { interval: 4 },
    )
    .toBe("riding");
  audio.setClipTime({ position: target, length });
  await expect.poll(() => distance(centreOf(slot("ball")), strokePoint(1, 0.5))).toBeLessThan(1);
});

test("a clip that fails sends the ball home and shows the error line", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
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
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });

  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Female" }).click();

  await expect.element(page.getByRole("button", { name: "Female", pressed: true })).toBeVisible();
  await expectPhase("home");
  expect(audio.stops).toBe(1);
  expectAtRest(motion);
  await userEvent.keyboard("{Escape}");
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");

  await startRiding({ audio, motion, line });
  expect(audio.started.at(-1)).toBe(shortCard().lines.female.clip?.url);
});

test("changing the voice away and back mid-ride leaves Play ready, not playing", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });

  await page.getByRole("button", { name: "More" }).click();
  for (const name of ["Female", "Male"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect
      .element(page.getByRole("button", { name, exact: true, pressed: true }))
      .toBeVisible();
  }
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await expectPhase("home");
  expectAtRest(motion);
  expect([audio.started.length, audio.stops]).toEqual([1, 1]);

  await startRiding({ audio, motion, line });
  expect(audio.started).toEqual([line.clip?.url, line.clip?.url]);
});

test.each([1, 0.75])("at %sx the ball moves on at the speed of the voice", async (speed) => {
  const { audio, motion, line } = await mountCard(shortCard());
  if (speed !== 1) await slower().click();
  await startRiding({ audio, motion, line });
  const { starts, ends } = timingOf(line);
  const from = (starts[0] ?? 0) + 0.02;
  playTo({ audio, motion, line, position: Math.max(from, running + growth / 1000) });
  const position = audio.clipTime()?.position ?? 0;
  expect(position + 0.04).toBeLessThan(ends[0] ?? 0);

  motion.advance(40);

  expectNear(centreOf(slot("ball")), pointAt(line, position + 0.04 * speed), 0.2);
});

test("Slower tapped mid-ride slows the voice and the ball where they are, and tapped again speeds them up", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
  playTo({ audio, motion, line, position: 0.8 });
  const tappedAt = centreOf(slot("ball"));

  for (const [speed, position] of [
    [0.75, 1.1],
    [1, 1.45],
  ] as const) {
    await slower().click();
    await expect.poll(() => audio.speed, { interval: 4 }).toBe(speed);
    if (speed === 0.75) expectNear(centreOf(slot("ball")), tappedAt);
    await expectPhase("riding");
    playTo({ audio, motion, line, position });
    expectNear(centreOf(slot("ball")), pointAt(line, position));
  }
  expect([audio.started.length, audio.stops]).toEqual([1, 0]);
});

test("More opened mid-ride leaves the voice and the ball alone", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
  await page.getByRole("button", { name: "More" }).click();
  await expect.element(page.getByRole("dialog", { name: "More" })).toBeVisible();
  playTo({ audio, motion, line, position: 1.1 });
  await expectPhase("riding");
  expectNear(centreOf(slot("ball")), pointAt(line, 1.1));
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  playTo({ audio, motion, line, position: 1.45 });
  expectNear(centreOf(slot("ball")), pointAt(line, 1.45));

  await page.getByRole("button", { name: "More" }).click();
  audio.finish();
  await expectPhase("returning");
  motion.advance();
  motion.advance(flight);
  await expectPhase("home");
  expectAtRest(motion);
  expect(audio.stops).toBe(0);
});

test("leaving the screen while the ball grows stops the clip and every frame", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startLeaving({ audio, motion, line });
  motion.advance(100);

  await page.getByRole("link", { name: "Back to Phrases" }).click();

  await expect.element(page.getByText("the list")).toBeVisible();
  expect(audio.stops).toBe(1);
  expect(motion.running).toBe(false);
  expect(document.querySelector('[data-slot="ball"]')).toBeNull();
});

test("a phrase without a Play button grows its ball on the first stroke and shrinks it away", async () => {
  const line = shortCard().lines.male;
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  mountScreen(function Row() {
    const playback = useClipPlayback({ audio, url: line.clip?.url });
    const ride = useBallRide({ playback, line, motion });
    return (
      <button type="button" onClick={playback.toggle}>
        <ToneSyllables syllables={line.syllables} size="list" ride={ride} />
      </button>
    );
  });
  const row = page.getByRole("button");
  await row.click();
  await expectPhase("waiting");
  sound({ audio, motion, line });
  motion.advance(70);
  await expectPhase("leaving");
  expectNear(centreOf(slot("ball")), pointAt(line, running + 0.07));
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
    audio.setClipTime({ position: 1, length: 4 });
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
  line: PhraseLine;
  unmount: () => void;
}

async function mountCard(
  card: PhraseCard,
  motion: FakeRideMotion | undefined = new FakeRideMotion(),
  audio = new FakeAudioPlayer(),
): Promise<MountedCard> {
  const injected: RideMotion | undefined = arguments.length === 3 ? undefined : motion;
  const slowerStore = createSlowerStore();
  const routes = mountRoutes({
    initialPath: "/phrases/card",
    routes: [
      { path: "/phrases", component: () => <p>the list</p> },
      {
        path: "/phrases/$id",
        component: function Card() {
          useParams({ strict: false });
          return (
            <PhraseCardScreen card={card} audio={audio} slower={slowerStore} motion={injected} />
          );
        },
      },
    ],
  });
  mounted.push(routes);
  await expect
    .poll(() => document.querySelector('[data-slot="tone-syllables"]'), { interval: 4 })
    .not.toBeNull();
  return { audio, motion, line: card.lines.male, unmount: routes.unmount };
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

function slower() {
  return page.getByRole("button", { name: "Slower" });
}

function playButton(): HTMLButtonElement {
  const button = play().element();
  if (!(button instanceof HTMLButtonElement)) throw new Error("Play is not a button");
  return button;
}

interface Playing {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
  line: PhraseLine;
}

interface PlayingTo extends Playing {
  position: number;
}

async function startLeaving(playing: Playing): Promise<void> {
  await play().click();
  await expectPhase("waiting");
  sound(playing);
  await expectPhase("leaving");
}

async function startRiding(playing: Playing): Promise<void> {
  await startLeaving(playing);
  playTo({ ...playing, position: running + growth / 1000 });
  await expectPhase("riding");
}

/** The clip starts to sound, and its clock starts to run. */
function sound({ audio, motion, line }: Playing): void {
  const { length } = timingOf(line);
  for (const position of [firstSound, running]) {
    audio.setClipTime({ position, length });
    motion.advance(((running - firstSound) * 1000) / audio.speed);
  }
}

/** The clip plays on to `position` at its own speed, with a frame at least every 20 ms of it. */
function playTo({ audio, motion, line, position }: PlayingTo): void {
  const { length } = timingOf(line);
  const from = audio.clipTime()?.position ?? 0;
  const frames = Math.ceil((position - from) / 0.02 - 1e-6);
  for (let frame = 1; frame <= frames; frame += 1) {
    audio.setClipTime({ position: from + ((position - from) * frame) / frames, length });
    motion.advance(((position - from) * 1000) / frames / audio.speed);
  }
}

function timingOf({ clip }: PhraseLine): ClipTiming {
  if (clip?.timing === undefined) throw new Error("the clip has no timing");
  return clip.timing;
}

function momentAt(line: PhraseLine, position: number): SyllableMoment {
  const moment = syllableAt(line, { position, length: timingOf(line).length });
  if (moment === undefined) throw new Error("the phrase has no syllables");
  return moment;
}

function pointAt(line: PhraseLine, position: number): Place {
  const { index, progress } = momentAt(line, position);
  return strokePoint(index, progress);
}

function filledWidth(index: number): number {
  const path = document.querySelectorAll<SVGPathElement>('[data-slot="tone-fill"]')[index];
  return path?.getBBox().width ?? Number.NaN;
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

function paintedSyllables() {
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

function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${red}, ${green}, ${blue})`;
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

function expectNear(place: Place, expected: Place, within = 1): void {
  expect(distance(place, expected)).toBeLessThan(within);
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
