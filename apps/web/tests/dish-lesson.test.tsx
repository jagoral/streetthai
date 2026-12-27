import type { Dish, PhraseLine } from "@streetthai/content";
import { useState } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { DishScreen } from "../src/features/food/dish-screen.tsx";
import { repeatTimeOf } from "../src/features/sounds/sounds-run.ts";
import { act } from "./build-up-harness.tsx";
import {
  expectNear,
  expectPhase,
  expectStandingOnEachSyllable,
  mountScreen,
  playTo,
  pointAt,
  centreOf,
  slot,
  sound,
  timingOf,
  useRidePage,
} from "./ball-ride-harness.tsx";
import { todaysCatalog, todaysDish } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { boxOf } from "./screen-checks.ts";

useRidePage([390, 844]);

const extras = await todaysCatalog.getOrderChanges("som-tam");
const quick = quickDish(await todaysDish("som-tam"));
const order = quick.sentences.male;
const timeToSayIt = repeatTimeOf(order.clip?.timing?.length ?? 0, 1);

test("a line plays, leaves time to say it, and plays again, and then waits", async () => {
  const motion = new FakeRideMotion();
  const { audio } = mountLesson(quick, motion);
  await playOrder().click();
  await expect.poll(() => audio.started).toEqual([order.clip?.url]);
  await expect.element(yourTurn()).not.toBeInTheDocument();
  audio.finish();
  await expect.element(yourTurn()).toBeVisible();
  await pass(motion, timeToSayIt - 1);
  expect(audio.started).toHaveLength(1);
  await act(() => motion.advance(1));
  await expect.poll(() => audio.started).toHaveLength(2);
  await expect.element(yourTurn()).not.toBeInTheDocument();
  audio.finish();
  await expect.element(playOrder()).toHaveAttribute("aria-pressed", "false");
  await expect.element(yourTurn()).not.toBeInTheDocument();
});

const waysOut = {
  "a second press": () => playOrder().click(),
  "a tap on a word": () => page.getByRole("button", { name: /papaya salad/ }).click(),
  "another line": () =>
    page.getByRole("button", { name: "Play: A bit less spicy, please." }).click(),
  "Show the vendor": () => page.getByRole("button", { name: "Show the vendor" }).click(),
};

test.each(Object.entries(waysOut))(
  "%s ends the line also in the time to say it, and it does not come back",
  async (_, leave) => {
    const motion = new FakeRideMotion();
    const { audio } = mountLesson(quick, motion);
    await playOrder().click();
    await expect.poll(() => audio.started).toHaveLength(1);
    audio.finish();
    await expect.element(yourTurn()).toBeVisible();
    await pass(motion, timeToSayIt - 1);
    await leave();
    await expect.element(yourTurn()).not.toBeInTheDocument();
    await pass(motion, timeToSayIt);
    expect(audio.started.slice(1)).not.toContain(order.clip?.url);
  },
);

test.each(Object.entries(waysOut))(
  "%s stops the line also when it has just come back",
  async (_, leave) => {
    const motion = new FakeRideMotion();
    const { audio } = mountLesson(quick, motion);
    await playOrder().click();
    await expect.poll(() => audio.started).toHaveLength(1);
    audio.finish();
    await expect.element(yourTurn()).toBeVisible();
    await pass(motion, timeToSayIt);
    await expect.poll(() => audio.started).toHaveLength(2);
    const stops = audio.stops;
    await leave();
    await expect.poll(() => audio.stops).toBeGreaterThan(stops);
  },
);

test("with reduced motion the ball stands on each syllable of the order and is home at once", async () => {
  const motion = new FakeRideMotion(true);
  const dish = await todaysDish("khao-soi");
  const { audio } = mountLesson(dish, motion);
  const playing = { audio, motion, line: dish.sentences.male };
  await playOrder().click();
  await expectPhase("waiting");
  sound(playing);
  await expectStandingOnEachSyllable(playing);
  await playOrder().click();
  await expectPhase("home");
  motion.advance();
  expect(motion.running).toBe(false);
  expect(audio.stops).toBe(1);
});

test("a tapped word stands on a tint while it sounds, and plays only its own part", async () => {
  const { audio } = mountLesson(quick);
  const word = page.getByRole("button", { name: /papaya salad/ });
  await expect.element(word).toHaveAttribute("data-lit", "false");
  await word.click();
  await expect.element(word).toHaveAttribute("data-lit", "true");
  expect(audio.parts).toHaveLength(1);
  expect(audio.started).toEqual([]);
  await expect.element(word).toHaveAttribute("data-lit", "false");
});

test("what the vendor hears stops when their screen closes, because the page has no Stop for it", async () => {
  const { audio } = mountLesson(quick);
  await page.getByRole("button", { name: "Show the vendor" }).click();
  const vendor = page.getByRole("dialog");
  await vendor.getByRole("button", { name: /^Play it out loud/ }).click();
  await expect.poll(() => audio.started).toHaveLength(1);
  const stops = audio.stops;
  await vendor.getByRole("button", { name: "Close" }).click();
  await expect.element(vendor).not.toBeInTheDocument();
  await expect.poll(() => audio.stops).toBeGreaterThan(stops);
});

test.each(["pad-kra-pao", "som-tam", "green-curry"])(
  "the ball rides the strokes of %s and never stands on a letter, also not on its way back",
  async (slug) => {
    const dish = await todaysDish(slug);
    const line = dish.sentences.male;
    const motion = new FakeRideMotion();
    const { audio } = mountLesson(dish, motion);
    const playing = { audio, motion, line };
    await playOrder().click();
    await expectPhase("waiting");
    sound(playing);
    await expectPhase("leaving");
    const { length } = timingOf(line);
    for (let position = 0.1; position < length; position += 0.04) {
      playTo({ ...playing, position });
      expect(lettersUnderBall()).toEqual([]);
    }
    await expectPhase("riding");
    expectNear(centreOf(slot("ball")), pointAt(line, audio.clipTime()?.position ?? 0), 6);
    audio.finish();
    await expectPhase("returning");
    for (let frame = 0; frame < 12; frame += 1) {
      motion.advance(16);
      expect(lettersUnderBall()).toEqual([]);
    }
    await expectPhase("home");
  },
);

function lettersUnderBall(): readonly string[] {
  const ball = boxOf(slot("ball"));
  const syllables = [
    ...document.querySelectorAll('[data-ride] [data-slot="tone-syllable-text"]'),
  ].filter((letters) => {
    const text = document.createRange();
    text.selectNodeContents(letters);
    const { left, right, top, height } = text.getBoundingClientRect();
    const isOver = ball.right > left && ball.left < right;
    return ball.width > 0 && isOver && ball.bottom > top && ball.top < top + height * lettersInLine;
  });
  return syllables.map(({ textContent }) => textContent);
}

/** Where the lowest letter, such as p or g, ends in the box of its line. */
const lettersInLine = 0.96;

/** A dish whose clips are short, so that the time to say a line is short too. */
function quickDish(dish: Dish): Dish {
  const { male, female } = dish.sentences;
  return { ...dish, sentences: { male: quickly(male), female: quickly(female) } };
}

function quickly<Line extends Pick<PhraseLine, "clip">>(line: Line): Line {
  const { clip } = line;
  if (clip?.timing === undefined) throw new Error("the clip has no timing");
  return { ...line, clip: { ...clip, timing: { ...clip.timing, length: 0.1 } } };
}

/** Lets `ms` go by for the screen. The first frame only tells it what time it is. */
async function pass(motion: FakeRideMotion, ms: number): Promise<void> {
  await act(() => motion.advance());
  await act(() => motion.advance(ms));
}

function playOrder() {
  return page.getByRole("button", { name: /^Play: .*, one / });
}

function yourTurn() {
  return page.getByText("Your turn: say it");
}

function mountLesson(dish: Dish, motion?: FakeRideMotion) {
  const audio = new FakeAudioPlayer();
  const slower = createSlowerStore();
  mountScreen(function Lesson() {
    const [voice, setVoice] = useState<"male" | "female">("male");
    return (
      <DishScreen
        dish={dish}
        changes={dish.slug === "som-tam" ? extras : []}
        audio={audio}
        slower={slower}
        voice={voice}
        onVoiceChange={setVoice}
        motion={motion}
      />
    );
  });
  return { audio };
}
