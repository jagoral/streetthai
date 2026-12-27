import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { roomScript } from "../src/features/sounds/room-mark.tsx";
import { SoundsStage } from "../src/features/sounds/sounds-stage.tsx";
import { useRidePage } from "./ball-ride-harness.tsx";
import { act, glide, press } from "./build-up-harness.tsx";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { open } from "./sounds-harness.tsx";

useRidePage();

test.for([
  [390, 844, [70, 70, 47, 44]],
  [360, 780, [56, 56, 42, 39]],
  [375, 667, [45, 45, 42, 32]],
  [390, 664, [45, 45, 47, 32]],
] as const)(
  "at %i by %i px the words have the sizes of the sheet and stand over the player",
  async ([width, height, sizes]) => {
    await page.viewport(width, height);
    await open();
    for (const [screen, size] of sizes.entries()) {
      const [largest] = document.querySelectorAll(
        `[data-screen="${screen}"] [data-slot="sound-word"]`,
      );
      const shown = Number.parseFloat(getComputedStyle(largest ?? document.body).fontSize);
      expect(Math.abs(shown - size), `screen ${screen + 1}: ${shown}`).toBeLessThanOrEqual(2);
      const lowest = Math.max(
        ...wordsOf(screen).map((word) => word.getBoundingClientRect().bottom),
      );
      const player = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
      expect(lowest).toBeLessThanOrEqual((player?.top ?? 0) - 11);
    }
    expect(document.documentElement.scrollWidth).toBe(width);
    expect(document.documentElement.scrollHeight, "nothing scrolls").toBe(height);
  },
);

test.for([
  [844, 390],
  [667, 375],
] as const)(
  "on a phone held sideways, %i by %i px, the words stand side by side over the player",
  async ([width, height]) => {
    await page.viewport(width, height);
    await open();
    const player = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
    const first: number[][] = [];
    for (const screen of [0, 1, 2]) {
      const shown = wordsOf(screen);
      const boxes = shown.map((word) => word.getBoundingClientRect());
      expect(new Set(boxes.map(({ top }) => Math.round(top))).size).toBe(1);
      expect(boxes[0]?.bottom).toBeLessThanOrEqual((player?.top ?? 0) + 1);
      const labels = shown.map((word) => word.querySelector("p")?.getBoundingClientRect().top ?? 0);
      expect(new Set(labels.map(Math.round)).size, "the labels stand on one line").toBe(1);
      const size = getComputedStyle(shown[0]?.firstElementChild ?? document.body).fontSize;
      if (screen < 2) first.push([Number.parseFloat(size), Math.round(boxes[0]?.top ?? 0)]);
    }
    expect(first[0], "screens 1 and 2 have one size and height").toEqual(first[1]);
    expect(document.documentElement.scrollHeight, "nothing scrolls").toBe(height);
  },
);

test.for([
  [390, 844],
  [320, 568],
  [195, 422],
  [844, 390],
  [667, 375],
] as const)(
  "at %i by %i px the help with a new vowel stands clear of its word and of the player",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { audio, motion } = await open(3, { motion: new FakeRideMotion(true) });
    await press("Play");
    for (const word of wordsOf(3)) {
      expect(covered(word), `${word.dataset["word"]} is said`).toBeLessThanOrEqual(2);
      const said = word.querySelector('[data-slot="sound-word"]')?.getBoundingClientRect();
      const help = word.querySelector('[data-slot="vowel-help"]')?.getBoundingClientRect();
      const isBeside = (help?.left ?? 0) >= (said?.right ?? 0);
      expect(isBeside || (help?.top ?? 0) >= (said?.bottom ?? 0)).toBe(true);
      expect(help?.right).toBeLessThanOrEqual(width);
      await act(() => audio.finish());
      await glide(motion, 2050);
    }
    expect(document.documentElement.scrollWidth).toBe(width);
  },
);

test("on a desktop the words of a screen stand on one line of 1040 px", async () => {
  await page.viewport(1280, 800);
  await open(0, { Screen: SoundsStage });
  for (const [screen, size] of [122, 122, 76, 88].entries()) {
    const shown = [
      ...document.querySelectorAll(`[data-screen="${screen}"] [data-slot="sound-word"]`),
    ];
    const boxes = shown.map((word) => word.getBoundingClientRect());
    expect(getComputedStyle(shown[0] ?? document.body).fontSize).toBe(`${size}px`);
    expect(new Set(boxes.map(({ top }) => Math.round(top))).size).toBe(1);
    expect(boxes[0]?.left).toBeCloseTo(120, 0);
    expect(boxes.at(-1)?.right).toBeLessThanOrEqual(1160);
  }
});

test.for([
  [320, 568],
  [640, 400],
  [320, 256],
] as const)(
  "at %i by %i px each word that is said, or has the focus, stands clear of the player",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { audio, motion } = await open(2, { motion: new FakeRideMotion(true) });
    await press("Play");
    for (const word of wordsOf(2)) {
      expect(covered(word), `${word.dataset["word"]} is said`).toBeLessThanOrEqual(2);
      await act(() => audio.finish());
      await glide(motion, 2050);
    }
    for (const word of wordsOf(2)) {
      window.scrollTo(0, 0);
      word.querySelector("button")?.focus();
      expect(covered(word), `${word.dataset["word"]} has the focus`).toBeLessThanOrEqual(2);
    }
    await press("Next");
    expect(document.documentElement.scrollWidth).toBe(width);
  },
);

test.for([
  [375, 553],
  [320, 568],
] as const)(
  "at %i by %i px the page scrolls before the line bends, and not while it does",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { audio, motion } = await open(0, { motion: new FakeRideMotion(true) });
    await press("Play");
    const { scrollY } = window;
    await act(() => audio.finish());
    await glide(motion, 450);
    expect(window.scrollY).toBe(scrollY);
    for (const word of wordsOf(0)) expect(covered(word)).toBeLessThanOrEqual(2);
  },
);

test.for([
  [360, 640, true],
  [844, 390, true],
  [390, 844, false],
  [1280, 700, true],
  [1100, 900, true],
  [1280, 800, false],
] as const)(
  "a page from the server of %i by %i px hides its words until they are measured: %s",
  async ([width, height, isMarked]) => {
    await page.viewport(width, height);
    const { dataset } = document.documentElement;
    runScript(roomScript);
    expect(dataset["room"] !== undefined).toBe(isMarked);
    const script = document.createElement("script");
    document.head.append(script);
    script.dispatchEvent(new Event("error"));
    script.remove();
    expect(dataset["room"], "a script that fails shows them").toBeUndefined();
  },
);

test("on a low screen the next word comes into sight as soon as the time to repeat begins", async () => {
  await page.viewport(320, 480);
  const { audio, motion } = await open(2, { motion: new FakeRideMotion(true) });
  await press("Play");
  const words = wordsOf(2);
  for (const [index, next] of words.slice(1).entries()) {
    await act(() => audio.finish());
    await glide(motion, 1800);
    expect(covered(next), `${next.dataset["word"]} comes next`).toBeLessThanOrEqual(2);
    expect(covered(words[index] ?? next), "the word to repeat stays").toBeLessThanOrEqual(2);
    await glide(motion, 250);
  }
});

test("when a clip failed on a low screen, the page ends at the top, where it says so", async () => {
  await page.viewport(320, 568);
  const { audio, motion } = await open(0, { motion: new FakeRideMotion(true) });
  await press("Play");
  await act(() => audio.fail(new ClipPlaybackError("clip.mp3")));
  await glide(motion, 450);
  expect(window.scrollY).toBeGreaterThan(0);
  await act(() => audio.finish());
  expect(window.scrollY).toBe(0);
});

test("at 320 by 256 px the text has the whole width", async () => {
  await page.viewport(320, 256);
  await open();
  const text = document.querySelector('[data-slot="sound-sentence"]')?.getBoundingClientRect();
  expect(text?.width).toBeGreaterThan(250);
});

test.for([
  [360, 640],
  [375, 667],
  [667, 375],
] as const)(
  "at %i by %i px a clip that fails says so in the place of the sentence, over no word",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { audio } = await open();
    await press("Play");
    await act(() => audio.fail(new ClipPlaybackError("clip.mp3")));
    const alert = document.querySelector('[role="alert"]')?.getBoundingClientRect();
    const [first] = wordsOf(0);
    expect(alert?.height).toBeGreaterThan(0);
    expect(alert?.bottom).toBeLessThanOrEqual(first?.getBoundingClientRect().top ?? 0);
  },
);

test("on a phone 320 px wide the consonants of one place in the mouth stand together", async () => {
  await page.viewport(320, 568);
  await open(2);
  const rows = wordsOf(2).map((word) => Math.round(word.getBoundingClientRect().top));
  expect([rows[0] === rows[1], rows[2] === rows[3], rows[3] === rows[4]]).toEqual([
    true,
    false,
    true,
  ]);
});

test.for([
  [1024, 768],
  [1280, 600],
  [1366, 625],
  [1440, 705],
  [1920, 1080],
] as const)(
  "in a window of %i by %i px everything fits, with 12 px over each label",
  async ([width, height]) => {
    await page.viewport(width, height);
    await open(0, { Screen: SoundsStage });
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    const player = document.querySelector('section[aria-label="Player"]')?.getBoundingClientRect();
    for (const screen of [0, 1, 2, 3]) {
      for (const word of wordsOf(screen)) {
        expect(word.getBoundingClientRect().bottom).toBeLessThan(player?.top ?? 0);
        const line = word.querySelector('[data-slot="tone-stroke"] path')?.getBoundingClientRect();
        const label = word.querySelector("p")?.getBoundingClientRect();
        expect((label?.top ?? 0) - (line?.bottom ?? 0)).toBeGreaterThanOrEqual(8);
      }
    }
  },
);

function wordsOf(screen: number): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[data-screen="${screen}"] [data-word]`)];
}

/** How many px of a word are under the player, or over the top of the window. */
function covered(word: Element): number {
  const { top, bottom, height } = word.getBoundingClientRect();
  const player = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
  const free = player?.top ?? 0;
  if (height > free) return top > 1 ? bottom - free : 0;
  return Math.max(bottom - free, -top, 0);
}

function runScript(text: string): void {
  const script = document.createElement("script");
  script.textContent = text;
  document.head.append(script);
  script.remove();
}
