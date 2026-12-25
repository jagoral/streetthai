import type { PhraseCard, Voice } from "@streetthai/content";
import { Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { ExchangeScreen } from "../src/features/phrases/exchange-screen.tsx";
import { PhraseCardScreen } from "../src/features/phrases/phrase-card-screen.tsx";
import { PhraseVoicesProvider, usePhraseVoices } from "../src/features/phrases/phrase-voices.tsx";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import {
  centreOf,
  expectAtRest,
  expectNear,
  expectPhase,
  expectStandingOnEachSyllable,
  flight,
  mountPaths,
  phraseCard,
  play,
  playTo,
  pointAt,
  slot,
  sound,
  startRiding,
  useRidePage,
  widthOf,
} from "./ball-ride-harness.tsx";
import { asTitle } from "../src/lib/as-title.ts";
import { firstDays } from "./phrase-card-page.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  settle,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

const card = phraseCard("pay-together");
const [firstReply, secondReply] = card.replyVariants;
if (!firstReply || !secondReply) throw new Error("the card needs two Reply Variants");
const playTheirs = page.getByRole("button", { name: "Play their line" });
const next = page.getByRole("button", { name: "Next reply" });

useRidePage();

test('the exchange shows your line and one reply, and no "You answer", microphone or Thai', async () => {
  await mount();

  const main = page.getByRole("main").element();
  expect(
    [...main.querySelectorAll("section")].map((part) => part.getAttribute("aria-label")),
  ).toEqual(["You say", "They may say", "Player"]);
  expect(chosenLine()).toBe("They may say");
  expect(sizes()).toEqual(["list", "long"]);
  expect(main.textContent).not.toMatch(/[฀-๿]|You answer/u);
  expect(
    [...main.querySelectorAll("a, button")].map((control) => control.getAttribute("aria-label")),
  ).toEqual([
    "Back to the phrase",
    "More",
    `Play: ${card.meaning}`,
    `Play: ${firstReply.meaning}`,
    "Next reply",
    "Slower",
    "Play their line",
  ]);
  expect(main.querySelector("a a, a button, button a, button button")).toBeNull();
  await expect.element(page.getByText("Preview Audio")).toBeVisible();
});

test("Next goes round the replies, stops the clip, and is not there for a single reply", async () => {
  const { audio } = await mount();
  await playTheirs.click();

  await next.click();
  await expect.element(page.getByText(asTitle(secondReply.meaning))).toBeVisible();
  await expect.element(page.getByText(asTitle(firstReply.meaning))).not.toBeInTheDocument();
  await expect.element(playTheirs).toHaveAttribute("aria-pressed", "false");
  expect(audio.stops).toBe(1);
  await playTheirs.click();
  expect(audio.started.at(-1)).toBe(secondReply.lines.male.clip?.url);

  await next.click();
  await expect.element(page.getByText(asTitle(firstReply.meaning))).toBeVisible();
});

test("Next also stops your line, and its ball goes with it", async () => {
  const { audio, motion } = await mount();
  await startRiding({
    audio,
    motion,
    line: card.lines.male,
    tap: () => line(card.meaning).click(),
  });

  await next.click();

  await expect.element(page.getByText(asTitle(secondReply.meaning))).toBeVisible();
  expect(chosenLine()).toBe("They may say");
  expect(audio.stops).toBe(1);
  expect(audio.clipTime()).toBeUndefined();
  await expect.element(line(card.meaning)).toHaveAttribute("aria-pressed", "false");
  await expect.element(playTheirs).toHaveAttribute("aria-pressed", "false");
  motion.advance();
  await expectPhase("home");
  expectAtRest(motion);
});

test("one reply has no Next", async () => {
  await mount({ ...card, replyVariants: [firstReply] });
  await expect.element(playTheirs).toBeVisible();
  await expect.element(next).not.toBeInTheDocument();
});

test("a tap chooses a line and plays it with the ball, there and back, and Play repeats it", async () => {
  const { audio, motion } = await mount();
  const yours = { audio, motion, line: card.lines.male, tap: () => line(card.meaning).click() };
  const theirs = {
    audio,
    motion,
    line: firstReply.lines.male,
    tap: () => line(firstReply.meaning).click(),
  };

  for (const [playing, who, playName] of [
    [theirs, "They may say", "Play their line"],
    [yours, "You say", "Play your line"],
    [theirs, "They may say", "Play their line"],
  ] as const) {
    await startRiding(playing);
    playTo({ ...playing, position: 0.7 });
    expect(chosenLine()).toBe(who);
    expect(audio.started.at(-1)).toBe(playing.line.clip?.url);
    expect(document.querySelectorAll('[data-slot="ball"]')).toHaveLength(1);
    expectNear(centreOf(slot("ball")), pointAt(playing.line, 0.7));
    expect(document.querySelectorAll('main [aria-pressed="true"]')).toHaveLength(2);
    await expect
      .element(page.getByRole("button", { name: playName }))
      .toHaveAttribute("data-ball", "away");
  }
  expect(sizes()).toEqual(["list", "long"]);

  audio.finish();
  await expectPhase("returning");
  motion.advance();
  motion.advance(flight - 1);
  expect(widthOf(slot("ball"))).toBeGreaterThan(30);
  motion.advance(1);
  await expectPhase("home");
  expectAtRest(motion);

  await playTheirs.click();
  expect(audio.started).toHaveLength(4);
  expect(audio.started.at(-1)).toBe(firstReply.lines.male.clip?.url);
  await line(firstReply.meaning).click();
  await expect.element(playTheirs).toHaveAttribute("aria-pressed", "false");
  expect(audio.stops).toBe(1);
});

test("leaving mid-ride stops the clip and every frame", async () => {
  const { audio, motion } = await mount();
  await startRiding({ audio, motion, line: firstReply.lines.male, tap: () => playTheirs.click() });

  await page.getByRole("link", { name: "Back to the phrase" }).click();

  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  expect(audio.stops).toBe(1);
  expect(motion.running).toBe(false);
});

test("with reduced motion the ball stands on each syllable of either line and is home at once", async () => {
  const { audio, motion } = await mount(card, new FakeRideMotion(true));
  for (const [spoken, meaning] of [
    [firstReply.lines.male, firstReply.meaning],
    [card.lines.male, card.meaning],
  ] as const) {
    const playing = { audio, motion, line: spoken };
    await line(meaning).click();
    await expectPhase("waiting");
    sound(playing);
    await expectPhase("riding");
    await expectStandingOnEachSyllable(playing);
    await line(meaning).click();
    await expectPhase("home");
    motion.advance();
    expectAtRest(motion);
  }
  expect(audio.stops).toBe(2);
});

describe.each(["light", "dark"] as const)("in %s, the longest exchange at 360px", (theme) => {
  test.each([1, 2])("at zoom %s nothing is cut and Play stays on screen", async (zoom) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(zoom);
    const long = phraseCard("order-holy-basil");
    const { audio } = await mount(long);
    await expect.element(playTheirs).toBeVisible();
    const main = page.getByRole("main").element();

    await settle(main);
    expectNothingCutAbovePlayer(main);

    await line(long.meaning).click();
    audio.fail(new ClipPlaybackError("offline"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    await settle(main);
    expectNothingCutAbovePlayer(main);
  });
});

function VoicesLayout() {
  const [voice, choose] = useState<Voice>("male");
  const [memory] = useState(createStageMemory);
  return (
    <PhraseVoicesProvider learner={{ voice, choose }} memory={memory}>
      <Outlet />
    </PhraseVoicesProvider>
  );
}

interface MountedExchange {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
}

async function mount(
  phrase: PhraseCard = card,
  motion = new FakeRideMotion(),
): Promise<MountedExchange> {
  const audio = new FakeAudioPlayer();
  const slowerStore = createSlowerStore();
  const path = `/phrases/${phrase.id}`;
  const memory = createStageMemory();
  const shared = { card: phrase, audio, motion, slower: slowerStore, memory };
  mountPaths({
    initialPath: `${path}/replies`,
    layout: VoicesLayout,
    routes: [
      {
        path: "/phrases/$id",
        component: () => (
          <PhraseCardScreen {...shared} topic={firstDays} voices={usePhraseVoices()} />
        ),
      },
      {
        path: "/phrases/$id/replies",
        component: () => <ExchangeScreen {...shared} voices={usePhraseVoices()} />,
      },
    ],
  });
  await expect.element(page.getByRole("heading", { level: 1 })).toBeInTheDocument();
  return { audio, motion };
}

function line(meaning: string) {
  return page.getByRole("button", { name: `Play: ${meaning}` });
}

function expectNothingCutAbovePlayer(main: Element): void {
  expectNoHorizontalOverflow(main);
  expectTargets(main);
  expectReadable(main);
  expectNoOverlap([
    ...main.querySelectorAll('[data-chosen] [data-slot="tone-syllables"], [data-chosen] p'),
    next.element(),
  ]);
  const footer = slot("screen-footer");
  expect(boxOf(footer).bottom).toBeCloseTo(window.innerHeight, 0);
  window.scrollTo(0, document.documentElement.scrollHeight);
  const last = [...main.querySelectorAll('[data-slot="tone-syllables"]')].at(-1);
  expect(last && boxOf(last).bottom).toBeLessThanOrEqual(boxOf(footer).top);
  window.scrollTo(0, 0);
}

function chosenLine(): string | null | undefined {
  return document.querySelector('[data-chosen="true"]')?.getAttribute("aria-label");
}

function sizes(): (string | undefined)[] {
  return [...document.querySelectorAll<HTMLElement>('[data-slot="tone-syllables"]')].map(
    ({ dataset }) => dataset["size"],
  );
}
