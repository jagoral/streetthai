import { afterEach, beforeEach, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
  type Box,
} from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import { mouse, touch } from "./touch.ts";
import { clipOf, wordSetCatalog } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const setup: AppSetup = {
  content: wordSetCatalog,
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

/** How long the Learner has for a word of 1.2 seconds, in ms. */
const clipPause = 2200;

useAppPage("play-all-test", [390, 844]);

beforeEach(async () => {
  await resetZoom();
});

afterEach(() => setMotion("reduce"));

test("Play all plays the words in their order, with the Learner's turn after each", async () => {
  const { audio, clock } = await openFruit();
  const before = rowTops();
  const release = clock.hold();
  await button("Play all words").click();
  expect(audio.started).toEqual([clipOf("word-mango")]);
  await expect.element(button("Stop")).toBeVisible();
  expect(marked()).toEqual(["mango, má high tone, mûang falling tone"]);
  expect(turns()).toEqual([]);

  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  expect(marked()).toEqual(["mango, má high tone, mûang falling tone"]);
  expect(document.querySelectorAll('[data-slot="ring"]')).toHaveLength(1);
  expect(audio.started).toHaveLength(1);
  expect(rowTops()).toEqual(before);

  release();
  await expect
    .poll(() => audio.started)
    .toEqual(["word-mango", "word-banana"].map((id) => clipOf(id)));
  expect(marked()).toEqual(["banana, glûai falling tone"]);
  expect(turns()).toEqual([]);
  await expect.element(button("Stop")).toHaveFocus();
});

test("Stop ends it at once, and a tap then plays one word without a turn", async () => {
  const { audio, clock } = await openFruit();
  clock.hold();
  await button("Play all words").click();
  await button("Stop").click();
  expect(audio.stops).toBe(1);
  await expect.element(button("Play all words")).toBeVisible();
  await expect.poll(marked).toEqual([]);
  await word(/^banana/).click();
  audio.finish();
  await expect.poll(marked).toEqual([]);
  expect(turns()).toEqual([]);
});

test("a tap on another row goes on from there, and a tap on the row that sounds stops", async () => {
  const { audio } = await openFruit();
  await button("Play all words").click();
  await word(/^watermelon/).click();
  expect(audio.started.at(-1)).toBe(clipOf("word-watermelon"));
  audio.finish();
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf("word-coconut"));
  await word(/^coconut/).click();
  await expect.element(button("Play all words")).toBeVisible();
  await expect.poll(marked).toEqual([]);
});

test("a call that takes the sound away stops it", async () => {
  const { audio } = await openFruit();
  await button("Play all words").click();
  audio.fail(new DOMException("The browser paused the clip.", "NotAllowedError"));
  await expect.element(button("Play all words")).toBeVisible();
  expect(audio.started).toHaveLength(1);
});

test("it stops when the Learner leaves the screen, also during their turn", async () => {
  const { audio, clock, router } = await openFruit();
  const release = clock.hold();
  await button("Play all words").click();
  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  await router.navigate({ to: "/phrases/words" });
  release();
  await expect.element(page.getByRole("heading", { level: 1, name: "Words" })).toBeVisible();
  expect(audio.started).toHaveLength(1);
});

test("the pause is two seconds for a short word, and the fill comes before the next clip", async () => {
  const { audio, clock } = await openFruit();
  await button("Play all words").click();
  const start = clock.now().getTime();
  audio.finish();
  await expect.poll(() => audio.started.length).toBe(2);
  expect(clock.now().getTime() - start).toBe(clipPause + 140);
});

test("clips that fail are passed over without a turn, and the end counts them above the button", async () => {
  await page.viewport(390, 640);
  const { audio } = await openFruit();
  await button("Play all words").click();
  audio.fail(new ClipPlaybackError("offline"));
  await expect.poll(() => audio.started.length).toBe(2);
  expect(turns()).toEqual([]);
  await expect.element(word(/^mango,/)).toHaveAccessibleDescription(/This clip didn't play/);
  await word(/^orange/).click();
  audio.fail(new ClipPlaybackError("offline"));
  await expect.element(page.getByText("2 words did not play.")).toBeInTheDocument();
  await expect.element(button("Play all words")).toBeVisible();
  expect(marked()).toEqual([]);
  expect(document.querySelector('[role="alert"]')).toBeNull();
  const act = button("Play all words").element();
  await expect.poll(() => boxOf(closingRow()).bottom).toBeLessThanOrEqual(boxOf(act).top);
  await word(/^mango,/).click();
  await expect.element(page.getByText("2 words did not play.")).not.toBeInTheDocument();
});

test("the list follows the words until the Learner moves it, and again after a tap on a row", async () => {
  await page.viewport(390, 640);
  const { audio } = await openFruit();
  await button("Play all words").click();
  const letGos: readonly (() => void)[] = [
    () => window.dispatchEvent(new Event("touchstart")),
    () => window.dispatchEvent(new Event("wheel")),
    () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown" })),
    () =>
      word(/^mango,/)
        .element()
        .focus({ preventScroll: true }),
  ];
  for (const letGo of letGos) {
    await word(/^pineapple/).click();
    window.scrollTo(0, 0);
    await playThrough(audio, audio.started.length + 1);
    await expect.poll(() => window.scrollY).toBeGreaterThan(20);
    const place = window.scrollY;
    letGo();
    await playThrough(audio, audio.started.length + 2);
    expect(window.scrollY).toBe(place);
  }
});

test("a mouse that is down on a row still chooses it when the next word comes meanwhile", async () => {
  await page.viewport(390, 640);
  const { audio } = await openFruit();
  await button("Play all words").click();
  await word(/^pineapple/).click();
  window.scrollTo(0, 0);
  const row = boxOf(word(/^mango,/).element());
  await mouse("mousePressed", row);
  await playThrough(audio, audio.started.length + 1);
  await mouse("mouseReleased", row);
  await expect.poll(marked).toEqual(["mango, má high tone, mûang falling tone"]);
  expect(audio.started.at(-1)).toBe(clipOf("word-mango"));
  await playThrough(audio, audio.started.length + 1);
  expect(audio.started.at(-1)).toBe(clipOf("word-banana"));
});

test.each(["touchstart", "pointerdown"])(
  "%s stops the list where it is, also on its last way",
  async (press) => {
    await setMotion("no-preference");
    await page.viewport(390, 640);
    const { audio } = await openFruit();
    await button("Play all words").click();
    await word(/^orange/).click();
    window.scrollTo(0, 0);
    await twoFrames();
    const place = new Promise<number>((resolve) => {
      window.addEventListener(
        "scroll",
        () => {
          window.dispatchEvent(new Event(press));
          resolve(window.scrollY);
        },
        { once: true },
      );
    });
    audio.finish();
    expect(await place).toBeGreaterThan(0);
    await twoFrames();
    await twoFrames();
    expect(window.scrollY).toBe(await place);
  },
);

test("a finger on Stop that lifts after the last word starts nothing, and Enter then plays", async () => {
  const { audio } = await openFruit();
  await button("Play all words").click();
  await word(/^orange/).click();
  const act = button("Stop").element();
  const { left, right, top, bottom } = boxOf(act);
  await touch("touchStart", [{ x: (left + right) / 2, y: (top + bottom) / 2 }]);
  audio.finish();
  await expect.element(button("Play all words")).toBeVisible();
  const before = audio.started.length;
  const clicked = new Promise((resolve) => {
    act.addEventListener("click", resolve, { once: true });
  });
  await touch("touchEnd", []);
  await clicked;
  await twoFrames();
  expect(audio.started).toHaveLength(before);
  button("Play all words").element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => audio.started.length).toBe(before + 1);
});

test("the ball does not scroll the page away from the focus", async () => {
  await page.viewport(390, 640);
  const { audio } = await openFruit();
  await button("Play all words").click();
  await word(/^guava/).click();
  word(/^mango,/)
    .element()
    .focus({ preventScroll: true });
  window.scrollTo(0, 0);
  await playThrough(audio, audio.started.length + 1);
  audio.setClipTime({ position: 0.4, length: 1.2 });
  await twoFrames();
  expect(window.scrollY).toBe(0);
  await userEvent.keyboard("{Enter}");
  await playThrough(audio, audio.started.length + 1);
  expect(window.scrollY).toBe(0);
});

test("an old error does not come back when Play all starts again", async () => {
  const { audio, clock } = await openFruit();
  await button("Play all words").click();
  audio.finish();
  await expect.poll(() => audio.started.length).toBe(2);
  audio.fail(new ClipPlaybackError("offline"));
  await expect.poll(() => audio.started.length).toBe(3);
  await button("Stop").click();
  const release = clock.hold();
  await button("Play all words").click();
  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  release();
  clock.hold();
  await expect.poll(marked).toEqual(["banana, glûai falling tone"]);
  expect(page.getByText(/This clip didn't play/).elements()).toEqual([]);
});

test("a tap on the row that the fill is on its way to plays it at once", async () => {
  const { audio, clock } = await openFruit();
  const release = clock.hold();
  await button("Play all words").click();
  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  release();
  clock.hold();
  await expect.poll(marked).toEqual(["banana, glûai falling tone"]);
  expect(audio.started).toHaveLength(1);
  await word(/^banana/).click();
  expect(audio.started).toEqual([clipOf("word-mango"), clipOf("word-banana")]);
  await expect.element(button("Stop")).toBeVisible();
});

test("a tap on the row whose turn it is plays its word again", async () => {
  const { audio, clock } = await openFruit();
  clock.hold();
  await button("Play all words").click();
  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  await word(/^mango,/).click();
  expect(audio.started).toEqual([clipOf("word-mango"), clipOf("word-mango")]);
  expect(turns()).toEqual([]);
});

test("the time of an earlier turn does not cut a later one short", async () => {
  const { audio, clock } = await openFruit();
  const endFirstTurn = clock.hold();
  await button("Play all words").click();
  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  clock.hold();
  await word(/^mango,/).click();
  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  endFirstTurn();
  await twoFrames();
  expect(turns()).toEqual(["mango"]);
  expect(audio.started).toHaveLength(2);
});

test("it stops when the phone is locked, also during the Learner's turn", async () => {
  const { audio, clock } = await openFruit();
  clock.hold();
  await button("Play all words").click();
  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  Object.defineProperty(document, "hidden", { configurable: true, value: true });
  document.dispatchEvent(new Event("visibilitychange"));
  Reflect.deleteProperty(document, "hidden");
  await expect.element(button("Play all words")).toBeVisible();
  expect(marked()).toEqual([]);
});

test("during the Learner's turn the ring stands on the start of the first stroke", async () => {
  const { audio, clock } = await openFruit();
  clock.hold();
  await button("Play all words").click();
  await word(/^watermelon/).click();
  audio.finish();
  await expect.poll(turns).toEqual(["watermelon"]);
  const ring = document.querySelector('[data-slot="ring"]');
  const stroke = ring?.closest("[data-tone]")?.querySelector('[data-slot="tone-stroke"] path');
  if (!ring || !stroke) throw new Error("the word has no ring on a stroke");
  expect(Math.abs(middle(boxOf(ring)) - middle(boxOf(stroke)))).toBeLessThan(1);
});

test("the fill slides to a neighbour, and fades to a row that a tap chose", async () => {
  await setMotion("no-preference");
  const { audio } = await openFruit();
  await button("Play all words").click();
  await holdAnimations();
  audio.finish();
  await expect.poll(() => audio.started.length).toBe(2);
  expect(fillsThatSlide()).toEqual(["banana"]);
  const [slide] = markedFill().getAnimations();
  expect(slide?.effect?.getTiming().duration).toBe(220);
  expect(Math.abs(boxOf(markedFill()).top - boxOf(firstFill()).top)).toBeLessThan(1);
  await word(/^coconut/).click();
  expect(fillsThatSlide()).toEqual([]);
  expect(audio.started.at(-1)).toBe(clipOf("word-coconut"));
});

test("with large text a small Stop stays at the bottom and has the focus meanwhile", async () => {
  await page.viewport(360, 740);
  await zoomText(2);
  const { audio, clock } = await openFruit();
  const main = page.getByRole("main").element();
  await settle(main);
  expect(visibleButtons()).toEqual(["Play all words"]);
  const release = clock.hold();
  await button("Play all words").click();
  await expect.element(button("Stop")).toHaveFocus();
  expect(boxOf(button("Stop").element()).bottom).toBeLessThanOrEqual(740);
  audio.finish();
  await expect.poll(turns).toEqual(["mango"]);
  await settle(main);
  expectNoHorizontalOverflow(main);
  expectTargets(main);
  expectReadable(main);
  await userEvent.keyboard("{Enter}");
  await expect.element(word(/^mango,/)).toHaveFocus();
  release();

  await button("Play all words").click();
  await word(/^orange/).click();
  button("Stop").element().focus();
  audio.finish();
  await expect.element(page.getByRole("link", { name: /in a phrase/ })).toHaveFocus();
});

test("with large text the list still moves to the last row, which takes the focus", async () => {
  await setMotion("no-preference");
  await page.viewport(360, 740);
  await zoomText(2);
  const { audio } = await openFruit();
  await button("Play all words").click();
  await word(/^orange/).click();
  button("Stop").element().focus();
  window.scrollBy({ top: -300, behavior: "instant" });
  audio.finish();
  await expect.poll(() => document.activeElement).toBe(closingRow());
  await expect.poll(() => boxOf(closingRow()).bottom).toBeLessThanOrEqual(740);
});

test.each([
  ["times", 360],
  ["colours", 360],
  ["fruits", 390],
] as const)("in %s at %i px every row has room for the Learner's turn", async (id, width) => {
  await page.viewport(width, 844);
  await mountApp(`/phrases/words/${id}`, setup);
  await expect.element(button("Play all words")).toBeVisible();
  for (const row of document.querySelectorAll('[data-slot="word-row"]')) {
    const [line, english, thai] = ["your-turn", "english", "thai"].map((name) =>
      row.querySelector(name === "your-turn" ? '[data-slot="your-turn"]' : `.word-lanes-${name}`),
    );
    if (!line || !english || !thai) throw new Error("a row has not all its parts");
    expect(boxOf(line).top).toBeGreaterThanOrEqual(boxOf(english).bottom - 1);
    expect(boxOf(line).bottom).toBeLessThanOrEqual(boxOf(row).bottom);
    expect(boxOf(line).right).toBeLessThanOrEqual(boxOf(thai).left);
  }
});

async function openFruit(): Promise<MountedApp> {
  const app = await mountApp("/phrases/words/fruits", setup);
  await expect.element(button("Play all words")).toBeVisible();
  return app;
}

/** Lets each clip end until `count` clips have started. */
async function playThrough(audio: PlayedAudio, count: number): Promise<void> {
  while (audio.started.length < count) {
    const heard = audio.started.length;
    audio.finish();
    await expect.poll(() => audio.started.length).toBeGreaterThan(heard);
  }
}

type PlayedAudio = Pick<MountedApp["audio"], "started" | "finish">;

function middle({ top, height }: Box): number {
  return top + height / 2;
}

function closingRow(): Element {
  const row = document.querySelector('[data-slot="closing-row"]');
  if (row === null) throw new Error("the set has no last row");
  return row;
}

function markedFill(): Element {
  const fill = document.querySelector(".word-row-fill[data-on]");
  if (fill === null) throw new Error("no row is marked");
  return fill;
}

function firstFill(): Element {
  const fill = document.querySelector(".word-row-fill");
  if (fill === null) throw new Error("the set has no rows");
  return fill;
}

async function twoFrames(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/** The words whose fill has the slide. It stays named on the row until the next one comes. */
function fillsThatSlide(): string[] {
  return [...document.querySelectorAll(".word-row-fill")]
    .filter((fill) => getComputedStyle(fill).animationName === "fill-slide")
    .map((fill) => fill.closest("li")?.querySelector("button")?.ariaLabel?.split(",")[0] ?? "");
}

async function setMotion(value: "reduce" | "no-preference"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}

function button(name: string) {
  return page.getByRole("button", { name, exact: true });
}

function word(name: RegExp) {
  return page.getByRole("button", { name });
}

function marked(): (string | null)[] {
  return [...document.querySelectorAll('[aria-current="true"]')].map((row) => row.ariaLabel);
}

/** The words that say it is the Learner's turn. */
function turns(): string[] {
  return [...document.querySelectorAll('[data-slot="your-turn"]')]
    .filter((line) => getComputedStyle(line).visibility === "visible")
    .map((line) => line.closest("li")?.querySelector("button")?.ariaLabel?.split(",")[0] ?? "");
}

function rowTops(): number[] {
  return [...document.querySelectorAll('[data-slot="word-row"]')].map(
    (row) => boxOf(row).top + window.scrollY,
  );
}

function visibleButtons(): string[] {
  return [...document.querySelectorAll("button")]
    .filter(
      (one) =>
        /^(Play all words|Stop)$/.test(one.textContent ?? "") &&
        one.checkVisibility({ visibilityProperty: true }),
    )
    .map((one) => one.textContent ?? "");
}
