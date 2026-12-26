import type { PriceItem } from "@streetthai/content";
import { StrictMode } from "react";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { PriceDrillScreen } from "../src/features/price-drill/price-drill-screen.tsx";
import { createStageMemory, type StageMemory } from "../src/stage/stage-memory.ts";
import { centreOf, expectNear, mountPaths, slot, useRidePage } from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { toPhrases } from "./prices-exit.ts";
import { packPricesAsAsked, seedPrices } from "./price-content.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectCoversNothing,
  expectInSightByTab,
  expectOnTop,
  expectReadable,
  expectTargets,
  settle,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";
import { unmixed } from "./random-from.ts";

const prices = packPricesAsAsked();

useRidePage();

test("the first price waits silently, dim, and gives nothing about the answer away", async () => {
  const { audio, motion } = mountDrill();
  await expect.element(heading(question)).toBeVisible();
  await expect.element(page.getByText("1 of 15")).toBeVisible();
  motion.advance();
  motion.advance(5000);
  expect(audio.started).toEqual([]);
  const main = page.getByRole("main").element();
  expect(main.querySelector('[lang="th"], [data-tone]')).toBeNull();
  expect(tileStates()).toEqual(["dim", "dim", "dim", "dim"]);
  for (const tile of tiles())
    expect(
      Number(getComputedStyle(tile).opacity),
      "a waiting amount can be read",
    ).toBeGreaterThanOrEqual(0.65);
  await page.getByRole("button", { name: "20 baht" }).click({ force: true });
  await expect.element(heading(question)).toBeVisible();

  await play("female").click();
  expect(audio.started).toEqual([clipOf(0, "female")]);
});

test("the ball crosses the line with the clip, and the amounts wake when it ends", async () => {
  const { audio, motion } = mountDrill();
  await play("female").click();
  await soundTo({ audio, motion }, 2);
  await expect.element(page.getByText("Can't hear it? Check volume or silent mode")).toBeVisible();
  await expect.element(play("female")).toHaveAttribute("data-ball", "away");
  const line = boxOf(slot("sound-line"));
  const { left } = boxOf(slot("sound-ball"));
  expect(Math.abs(left - (line.left + line.width / 2))).toBeLessThan(4);

  await play("female").click();
  await expect.element(play("female")).toHaveAttribute("aria-pressed", "false");
  expect(tileStates()).toEqual(["dim", "dim", "dim", "dim"]);

  await play("female").click();
  audio.finish();
  await expect.poll(tileStates).toEqual(["live", "live", "live", "live"]);
});

test("amounts wake two seconds after the clip when its end is never reported", async () => {
  const { audio, motion } = mountDrill();
  await play("female").click();
  await soundTo({ audio, motion }, 2);
  await expect.element(play("female")).toHaveAttribute("data-ball", "away");
  motion.advance();
  motion.advance(3900);
  expect(tileStates()).toEqual(["dim", "dim", "dim", "dim"]);
  motion.advance(200);
  await expect.poll(tileStates).toEqual(["live", "live", "live", "live"]);
});

test("a pick turns the line into strokes, keeps the amounts in place, and Next plays the next price", async () => {
  await page.viewport(390, 844);
  const { audio, motion } = mountDrill();
  await hear(audio, "female");
  await settle(page.getByRole("main").element());
  const before = tilePlaces();
  expect(boxOf(play("female").element()).width).toBe(92);
  const line = boxOf(slot("sound-line"));

  await page.getByRole("button", { name: "50 baht" }).click();
  await expect.element(heading("Not quite. You picked 50 baht. It was 20 baht.")).toHaveFocus();
  motion.advance();
  expectNear(centreOf(slot("ring")), { x: line.left + 1.5, y: line.top + line.height / 2 }, 2);
  motion.advance(500);
  await settle(page.getByRole("main").element());
  expect(tileStates()).toEqual(["right", "out", "picked", "out"]);
  expect(tilePlaces()).toEqual(before);
  expect(audio.started).toHaveLength(1);

  await play("female").click();
  await soundTo({ audio, motion }, 2);
  await expect.poll(() => slot("tone-syllables").dataset["ride"]).toBe("riding");
  await expect.element(play("female")).toHaveAttribute("data-ball", "away");
  expect(boxOf(play("female").element()).width).toBe(60);

  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(page.getByText("2 of 15")).toBeVisible();
  expect(audio.started).toHaveLength(2);
  motion.advance();
  motion.advance(700);
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf(1, "male"));
  await expect.element(play("male")).toHaveAttribute("aria-pressed", "true");
});

test.each([
  [320, 568],
  [375, 553],
  [375, 629],
  [390, 664],
])("at %i x %i the hint about silent mode covers nothing", async (width, height) => {
  await page.viewport(width, height);
  const { audio, motion } = mountDrill();
  await play("female").click();
  await soundTo({ audio, motion }, 1);
  const hint = page.getByText("Can't hear it? Check volume or silent mode");
  await expect.element(hint).toBeVisible();
  expectCoversNothing(hint.element());
});

test("with reduced motion the ring stays at the start of the line", async () => {
  const { audio, motion } = mountDrill({ motion: new FakeRideMotion(true) });
  await play("female").click();
  await soundTo({ audio, motion }, 2);
  await expect.element(page.getByText("Can't hear it? Check volume or silent mode")).toBeVisible();
  expect(slot("sound-ring")).toBeDefined();
  await expect.element(play("female")).toHaveAttribute("data-ball", "home");
});

test("a clip that cannot load offers Try again and Skip, and a skipped price leaves the count", async () => {
  const { audio } = mountDrill();
  await play("female").click();
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(page.getByRole("alert")).toHaveTextContent("Couldn't play this price.");
  await page.getByRole("button", { name: "Try again" }).click();
  expect(audio.started).toHaveLength(2);
  audio.fail(new ClipPlaybackError("clip"));
  await page.getByRole("button", { name: "Skip" }).click();
  await expect.element(page.getByText("1 of 14")).toBeVisible();
});

test("a replay that fails after the answer turns Play into Try again, and Next still works", async () => {
  const { audio } = mountDrill();
  await hear(audio, "female");
  await page.getByRole("button", { name: "20 baht" }).click();
  await play("female").click();
  audio.fail(new ClipPlaybackError("clip"));
  await page.getByRole("button", { name: "Try again" }).click();
  expect(audio.started).toHaveLength(3);
  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(page.getByText("2 of 15")).toBeVisible();
});

test("the results play a missed price, and Try again asks it in the other voice until all are right", async () => {
  const items = prices.slice(0, 4);
  const { audio, motion } = mountDrill({ items });
  await finishRound({ audio, motion }, items, 1);
  await expect.element(heading("3 of 4 heard right")).toHaveFocus();
  await expect.element(page.getByRole("heading", { name: "One to hear again" })).toBeVisible();
  expect(heardRight()).toEqual([true, false, true, true]);
  const row = page.getByRole("button", { name: /^Play: It was 40 baht\./ });
  await row.click();
  await expect.element(row).toHaveAttribute("aria-pressed", "true");
  expect(audio.started.at(-1)).toBe(clipOf(1, "male"));

  await page.getByRole("button", { name: "Try 1 again" }).click();
  await expect.element(page.getByText("1 of 1")).toBeVisible();
  await finishRound({ audio, motion }, items.slice(1, 2));
  expect(audio.started.at(-1)).toBe(clipOf(1, "female"));
  await expect.element(heading("1 of 1 heard right")).toBeVisible();
  expect(heardRight()).toEqual([true, true, true, true]);
  await expect
    .element(page.getByRole("link", { name: "Done" }))
    .toHaveAttribute("href", "/phrases");

  const started = audio.started.length;
  await page.getByRole("button", { name: "Go again" }).click();
  await expect.element(page.getByText("1 of 4")).toBeVisible();
  motion.advance();
  motion.advance(5000);
  expect(audio.started).toHaveLength(started);
});

test("a clean run says all were heard right, and a double tap on the last Next stays there", async () => {
  const items = prices.slice(0, 1);
  const { audio } = mountDrill({ items });
  await hear(audio, "female");
  await page.getByRole("button", { name: "20 baht" }).click();
  await page.getByRole("button", { name: "Next" }).dblClick();
  await expect.element(heading("All 1 heard right")).toBeVisible();
});

test("closing after an answer shows the result so far, and the run goes on with the next price", async () => {
  const items = prices.slice(0, 4);
  const { audio } = mountDrill({ items });
  await expect.element(close()).toBeVisible();
  await hear(audio, "female");
  await page.getByRole("button", { name: "50 baht" }).click();
  await close().click();
  await expect.element(heading("0 of 1 heard right")).toHaveFocus();
  await expect.element(page.getByRole("heading", { name: "One to hear again" })).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "Done" }))
    .toHaveAttribute("href", "/phrases");
  await expect.element(page.getByRole("button", { name: /^Try/ })).not.toBeInTheDocument();

  await page.getByRole("button", { name: "Go on with price 2" }).click();
  await expect.element(page.getByText("2 of 4")).toBeVisible();
  await expect.element(heading(question)).toBeVisible();
});

test("a run that was closed early goes on where it was after Done", async () => {
  const memory = createStageMemory();
  const { audio } = mountDrill({ items: prices.slice(0, 4), memory });
  await hear(audio, "female");
  await page.getByRole("button", { name: "20 baht" }).click();
  await close().click();
  await expect.element(heading("All 1 heard right")).toBeVisible();
  await page.getByRole("link", { name: "Done" }).click();
  await expect.element(page.getByText("Phrases")).toBeVisible();
  mountDrill({ items: prices.slice(0, 4), memory });
  await expect.element(page.getByText("1 of 4")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Next" })).toBeVisible();
});

test("before the first answer the cross leaves at once", async () => {
  mountDrill();
  await close().click();
  await expect.element(page.getByText("Phrases")).toBeVisible();
});

test("without a playable price the screen says so and can be closed", async () => {
  mountDrill({ items: seedPrices() });
  await expect.element(page.getByText("No prices to practise in this voice yet.")).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "Close" }))
    .toHaveAttribute("href", "/phrases");
});

test.each([
  [360, 740, 1],
  [390, 844, 1],
  [390, 844, 2],
])("at %ix%i and %ix text the longest answer and the results fit", async (width, height, zoom) => {
  await page.viewport(width, height);
  const items = prices.filter(({ id }) => ["baht-250", "baht-1200", "baht-1500"].includes(id));
  const { audio, motion } = mountDrill({ items });
  if (zoom > 1) await zoomText(zoom);
  await hear(audio, "female");
  await page.getByRole("button", { name: "1200 baht" }).click();
  await expect.element(page.getByRole("button", { name: "Next" })).toBeInViewport();
  await settle(mainOf());
  expectNoHorizontalOverflow(mainOf());
  expectReadable(mainOf(), '[data-slot="tone-syllable-text"], h1, [data-result] *');
  expectTargets(mainOf());
  expect(document.documentElement.scrollHeight <= height).toBe(zoom === 1);

  await page.getByRole("button", { name: "Next" }).click();
  await finishRound({ audio, motion }, items, 2, 1);
  await expect.element(heading("1 of 3 heard right")).toBeVisible();
  await settle(mainOf());
  expectNoHorizontalOverflow(mainOf());
  expectTargets(mainOf());
});

test("on a low screen a keyboard finds each amount over Play, and the result and the next question at the top", async () => {
  await page.viewport(640, 360);
  const { audio } = mountDrill();
  await hear(audio, "female");
  for (const tile of tiles()) {
    const name = tile.getAttribute("aria-label") ?? "";
    await expectInSightByTab(page.getByRole("button", { name, exact: true }));
  }
  expect(window.scrollY).toBeGreaterThan(0);
  await userEvent.keyboard("{Enter}");
  const result = page.getByRole("heading", { level: 1 });
  await expect.element(result).toHaveFocus();
  await expectOnTop(result);

  window.scrollTo(0, 200);
  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(heading(question)).toBeVisible();
  await expect.poll(() => window.scrollY).toBe(0);
});

test.each([160, 180])(
  "at 200% zoom, %i px wide, Next stays one word in one line",
  async (width) => {
    await page.viewport(width, 284);
    const { audio } = mountDrill();
    await hear(audio, "female");
    await page.getByRole("button", { name: "50 baht" }).click();
    const next = page.getByRole("button", { name: "Next" });
    await expect.element(next).toBeVisible();
    const range = document.createRange();
    range.selectNodeContents(next.element());
    expect(range.getClientRects()).toHaveLength(1);
  },
);

test("with a large browser font the tick stands clear of the amount", async () => {
  await page.viewport(320, 568);
  document.documentElement.style.fontSize = "24px";
  onTestFinished(() => void document.documentElement.style.removeProperty("font-size"));
  const { audio } = mountDrill();
  await hear(audio, "female");
  await page.getByRole("button", { name: "20 baht" }).click();
  const tile = document.querySelector('[data-result="right"]');
  const [amount, tick] = [...(tile?.children ?? [])].map(boxOf);
  const spaceOverDigits = 16;
  expect(tick?.bottom).toBeLessThanOrEqual((amount?.top ?? 0) + spaceOverDigits);
});

test("a tap on Play just after the clip started by itself does not stop it", async () => {
  const { audio, motion } = mountDrill();
  await hear(audio, "female");
  await page.getByRole("button", { name: "20 baht" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(page.getByText("2 of 15")).toBeVisible();
  motion.advance();
  motion.advance(700);
  await expect.element(play("male")).toHaveAttribute("aria-pressed", "true");
  const { stops } = audio;
  await play("male").click();
  expect([audio.started.length, audio.stops]).toEqual([2, stops]);
  await expect.element(play("male")).toHaveAttribute("aria-pressed", "true");
  audio.finish();
  await expect.poll(tileStates).toEqual(["live", "live", "live", "live"]);
});

test("in StrictMode, which runs effects twice, the next clip starts once and Play stops it", async () => {
  const { audio, motion } = mountDrill({ isStrict: true });
  await hear(audio, "female");
  await page.getByRole("button", { name: "20 baht" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(page.getByText("2 of 15")).toBeVisible();
  motion.advance();
  motion.advance(700);
  await expect.element(play("male")).toHaveAttribute("aria-pressed", "true");
  expect(audio.started).toHaveLength(2);
  motion.advance();
  motion.advance(700);
  await play("male").click();
  await expect.element(play("male")).toHaveAttribute("aria-pressed", "false");
});

const question = "Which price did you hear?";

interface MountedDrill {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
}

interface MountOptions {
  items?: readonly PriceItem[];
  motion?: FakeRideMotion;
  isStrict?: boolean;
  memory?: StageMemory;
}

function mountDrill({
  items = prices,
  motion = new FakeRideMotion(),
  isStrict = false,
  memory = createStageMemory(),
}: MountOptions = {}): MountedDrill {
  const audio = new FakeAudioPlayer();
  const drill = (
    <PriceDrillScreen
      prices={items}
      audio={audio}
      memory={memory}
      random={unmixed}
      exit={toPhrases}
      motion={motion}
    />
  );
  mountPaths({
    initialPath: "/prices",
    routes: [
      { path: "/phrases", component: () => <p>Phrases</p> },
      {
        path: "/prices",
        component: () => (isStrict ? <StrictMode>{drill}</StrictMode> : drill),
      },
    ],
  });
  return { audio, motion };
}

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

function close() {
  return page.getByRole("link", { name: "Close" });
}

function play(voice: "male" | "female") {
  return page.getByRole("button", { name: `Play the price, ${voice} voice`, exact: true });
}

function mainOf(): Element {
  return page.getByRole("main").element();
}

function tiles(): Element[] {
  return [...document.querySelectorAll("[data-result]")];
}

function tileStates(): (string | null)[] {
  return tiles().map((tile) => tile.getAttribute("data-result"));
}

function tilePlaces(): number[][] {
  return tiles().map((tile) => {
    const { left, top, height } = boxOf(tile);
    return [left, top, height].map(Math.round);
  });
}

function heardRight(): boolean[] {
  return [...document.querySelectorAll("[data-heard]")].map(
    (dash) => dash.getAttribute("data-heard") === "true",
  );
}

function clipOf(index: number, voice: "male" | "female"): string | undefined {
  return prices[index]?.lines[voice]?.clip?.url;
}

/** Plays the open price to its end. */
async function hear(audio: FakeAudioPlayer, voice: "male" | "female"): Promise<void> {
  await play(voice).click();
  audio.finish();
  await expect.poll(tileStates).toEqual(["live", "live", "live", "live"].slice(0, tiles().length));
}

/** Answers every price of a round, with a wrong pick at `missed`. */
async function finishRound(
  { audio, motion }: MountedDrill,
  items: readonly PriceItem[],
  missed?: number,
  from = 0,
): Promise<void> {
  for (const [index, { amount }] of items.entries()) {
    if (index < from) continue;
    await expect.element(page.getByText(`${index + 1} of ${items.length}`)).toBeVisible();
    const started = audio.started.length;
    motion.advance();
    motion.advance(700);
    if (audio.started.length === started) {
      await page.getByRole("button", { name: /^Play the price/ }).click();
    }
    audio.finish();
    await expect.poll(() => new Set(tileStates())).toEqual(new Set(["live"]));
    const names = tiles().map((tile) => tile.getAttribute("aria-label"));
    const other = names.find((name) => name !== `${amount} baht`) ?? "";
    await page
      .getByRole("button", { name: index === missed ? other : `${amount} baht`, exact: true })
      .click();
    await page.getByRole("button", { name: "Next" }).click();
  }
}

/** Lets a clip of 4 seconds sound up to `position`. */
async function soundTo({ audio, motion }: MountedDrill, position: number): Promise<void> {
  await expect
    .element(page.getByRole("button", { name: /^Play the price/ }))
    .toHaveAttribute("aria-pressed", "true");
  for (let at = 0.05; at <= position + 0.001; at += 0.05) {
    audio.setClipTime({ position: at, length: 4 });
    motion.advance(50);
  }
}
