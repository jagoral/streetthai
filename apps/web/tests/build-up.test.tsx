import type { Voice } from "@streetthai/content";
import { useState } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import type { SoundStart } from "../src/audio/sound-start.ts";
import { BuildUpScreen } from "../src/features/build-up/build-up-screen.tsx";
import type { OpenStep } from "../src/features/steps/use-open-step.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import {
  act,
  drag,
  finger,
  glide,
  left,
  letGo,
  loaded,
  press,
  ride,
  said,
  seenWords,
  sound,
  spellingOf,
  spoken,
  word,
} from "./build-up-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { pageReady } from "./page-changed.ts";

useRidePage([390, 844]);

test("Next prepares the clip in the tap, and the step plays once its new word stands", async () => {
  const { audio, motion } = await open("can");
  expect(audio.loaded, "every step, then the whole line again and both replies").toHaveLength(8);
  await press("Play");
  expect(names()).toEqual(["Stop", "Next, without playing"]);
  await act(() => audio.finish());
  expect(names()).toEqual(["Play", "Next"]);

  const known = word("dâai");
  await glide(motion, 310);
  await press("Next");
  expect([audio.prepared.length, audio.started.length]).toEqual([1, 1]);
  expect(names(), "Next stays while the words move").toEqual(["Play", "Next"]);
  await glide(motion, 230);
  expect(said()).toEqual(["dâai"]);
  await glide(motion, 280);
  expect(audio.started).toHaveLength(1);
  await glide(motion, 20);
  expect(said()).toEqual(["dâai", "mái"]);
  expect(audio.started).toHaveLength(2);
  expect(names()).toEqual(["Stop", "Next, without playing"]);
  expect(word("dâai"), "a known word keeps its element").toBe(known);
  expect(document.activeElement?.ariaLabel, "the button keeps the focus").toBe(
    "Next, without playing",
  );
});

test("no word jumps when a glide starts", async () => {
  const { motion } = await open("can");
  for (const steps of [2, 3, 4]) {
    const before = places();
    await press("Next, without playing");
    expect(near(places(), before), `on the way to step ${steps}`).toBe(true);
    await glide(motion, 1500);
  }
});

test("a late second tap on Next skips no step, and Stop works at once", async () => {
  const { audio, motion } = await open("can", { step: 0, isHeard: true });
  await press("Next");
  await glide(motion, 540);
  expect(names()).toEqual(["Stop", "Next, without playing"]);
  await press("Next, without playing");
  expect(title(), "the tap came too soon after the first one").toBe("Can I?");
  await press("Stop");
  expect(names()).toEqual(["Play", "Next"]);
  await press("Next");
  expect(title()).toBe("Can I pay?");
  expect(audio.prepared).toHaveLength(2);
});

test("the same place says the word again, as often as the Learner likes", async () => {
  const { audio } = await open("can");
  for (const times of [1, 2, 3]) {
    const place = document.querySelector('[aria-label="Play"]')?.getBoundingClientRect();
    await press("Play");
    await act(() => audio.finish());
    expect(audio.started).toHaveLength(times);
    expect(title()).toBe("Can");
    expect(document.querySelector('[aria-label="Play"]')?.getBoundingClientRect()).toEqual(place);
  }
});

test("a double tap on Next is one tap, also before the word was heard", async () => {
  const { motion } = await open("can");
  await press("Next, without playing");
  for (const wait of [200, 280]) {
    await glide(motion, wait);
    await press("Next, without playing");
    expect(title()).toBe("Can I?");
  }
  await glide(motion, 130);
  await press("Next, without playing");
  expect(title()).toBe("Can I pay?");
});

test("Slower says the word slowly at once, and turned off it says nothing", async () => {
  const { audio } = await open("can");
  await press("Slower");
  expect([names()[0], audio.started.length, audio.speed]).toEqual(["Stop", 1, 0.75]);
  await act(() => audio.finish());
  await press("Slower");
  expect([names()[0], audio.started.length]).toEqual(["Play", 1]);
});

test("a double tap on Play plays the word, and a later tap stops it", async () => {
  const { audio, motion } = await open("can");
  await press("Play");
  await glide(motion, 200);
  await press("Stop");
  expect([names()[0], audio.started.length]).toEqual(["Stop", 1]);
  await glide(motion, 210);
  await press("Stop");
  expect(names()).toEqual(["Play", "Next"]);
});

test("a tap soon after the next step stands goes on, but nobody leaves before the finished sentence", async () => {
  const { audio, motion, done } = await open("can", { step: 1, isHeard: true });
  await press("Next");
  await glide(motion, 480);
  await press("Next");
  expect(title(), "a slow double tap").toBe("Can I pay?");
  await glide(motion, 130);
  await act(() => audio.finish());
  await press("Next");
  expect(title()).toBe("Can I pay by scanning a QR code?");
  await press("Next phrase");
  await glide(motion, 600);
  await press("Next phrase");
  expect(done).toEqual([]);
  await glide(motion, 100);
  expect(names()[0], "it plays").toBe("Stop");
  await glide(motion, 310);
  await press("Next phrase");
  expect(done).toEqual(["done"]);
});

test("a whole Build-up works without sound", async () => {
  const { audio, motion, done } = await open("can");
  for (const next of ["Can I?", "Can I pay?", "Can I pay by scanning a QR code?"]) {
    await press("Next, without playing");
    await glide(motion, 700);
    expect(title()).toBe(next);
  }
  expect(names()).toEqual(["Play", "Next phrase"]);
  await press("Next phrase");
  expect(done).toEqual(["done"]);
  expect([audio.started, audio.prepared]).toEqual([[], []]);
});

test("Play in the glide is Stop at once, and Stop takes the wait back", async () => {
  const { audio, motion } = await open("can");
  await press("Next, without playing");
  await glide(motion, 60);
  await press("Play");
  expect(names()[0]).toBe("Stop");
  await glide(motion, 410);
  await press("Stop");
  await glide(motion, 700);
  expect(audio.started).toEqual([]);
  expect(names()[1]).toBe("Next");
});

test("a clip that cannot play says so, and Next takes the ink", async () => {
  const { audio } = await open("can");
  await press("Play");
  await act(() => audio.fail(new ClipPlaybackError("no clip")));
  expect(document.querySelector("[role=alert]")?.textContent).toContain("This clip didn't play.");
  expect(names()).toEqual(["Play", "Next"]);
  await press("Play");
  expect(names()).toEqual(["Stop", "Next"]);
});

test("a clip that cannot play moves no word, and a screen reader hears the button that is there", async () => {
  await page.viewport(360, 640);
  const { audio, motion } = await open("can", { step: 0, isHeard: true });
  await press("Next");
  await glide(motion, 900);
  const before = places();
  await act(() => audio.fail(new ClipPlaybackError("clip.mp3")));
  await glide(motion, 300);
  const error = document.querySelector('[role="alert"]')?.getBoundingClientRect();
  const meanings = document.querySelector('[data-slot="step-meanings"][data-step="1"] li');
  expect(error?.top).toBeGreaterThan(meanings?.getBoundingClientRect().bottom ?? Infinity);
  expect(near(places(), before)).toBe(true);
  expect(spoken()).toMatch(/Step 2 of 4\..* Next\.$/);
});

test.for([
  [375, 667],
  [360, 640],
  [390, 844],
] as const)(
  "at %i by %i px the line about a failed clip covers nothing on the last step",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { audio } = await open("can", { step: 3, isHeard: false });
    await press("Play");
    await act(() => audio.fail(new ClipPlaybackError("clip.mp3")));
    const error = document.querySelector('[role="alert"]')?.getBoundingClientRect();
    const meanings = [
      ...document.querySelectorAll('[data-slot="step-meanings"][data-step="3"] li'),
    ];
    const lowest = Math.max(...meanings.map((one) => one.getBoundingClientRect().bottom));
    const player = document.querySelector('section[aria-label="Player"] .screen-act');
    expect(error?.top).toBeGreaterThanOrEqual(lowest);
    expect(error?.bottom).toBeLessThanOrEqual(player?.getBoundingClientRect().top ?? 0);
    const replies = page.getByRole("button", { name: /^They may say: / }).element();
    expect(isSeen(replies)).toBe(true);
    expect(error?.top).toBeGreaterThanOrEqual(replies.getBoundingClientRect().bottom);
  },
);

test("a clip that the browser refuses leaves Play", async () => {
  const { audio } = await open("can");
  await press("Play");
  await act(() => audio.fail(new Error("NotAllowedError")));
  expect(names()).toEqual(["Play", "Next, without playing"]);
  expect(document.querySelector("[role=alert]")).toBeNull();
});

test("the strokes before the open step lead back, and nothing plays there", async () => {
  const { audio, motion } = await open("can", { step: 2, isHeard: true });
  const steps = page.getByRole("navigation", { name: "Steps" });
  expect(
    steps
      .getByRole("button")
      .elements()
      .map((one) => one.ariaLabel),
  ).toEqual(["Step 1, Can", "Step 2, Can I?", "Step 3, Can I pay?"]);
  expect(document.querySelector("[aria-current=step]")?.ariaLabel).toBe("Step 3, Can I pay?");
  await press("Step 1, Can");
  expect(title()).toBe("Can");
  await glide(motion, 700);
  expect(said()).toEqual(["dâai"]);
  expect(audio.started).toEqual([]);
  expect(document.activeElement?.ariaLabel, "the focus stays").toBe("Step 1, Can");
  expect(document.activeElement?.ariaDisabled).toBe("true");
});

test("a swipe moves the words, stops the clip only when it goes on, and leaves the step silent", async () => {
  const { audio, motion } = await open("can", { step: 1, isHeard: true });
  await press("Play");
  const before = left(word("mái"));
  await drag(motion, [-8, -48]);
  expect(left(word("mái"))).toBeGreaterThan(before);
  await letGo(-48);
  await glide(motion, 700);
  expect(title(), "it went back").toBe("Can I?");
  expect(names()[0], "the clip plays on").toBe("Stop");

  const stops = audio.stops;
  await drag(motion, [-8, -80]);
  await letGo(-80);
  expect(title()).toBe("Can I pay?");
  expect(audio.stops).toBeGreaterThan(stops);
  await glide(motion, 900);
  expect(said()).toEqual(["jàai", "dâai", "mái"]);
  expect(names()).toEqual(["Play", "Next, without playing"]);
});

test("a short flick goes on, but not once the finger has rested", async () => {
  const { motion } = await open("can", { step: 1, isHeard: false });
  await flick(90);
  await glide(motion, 900);
  expect(title()).toBe("Can I?");
  await flick(9);
  await glide(motion, 900);
  expect(title()).toBe("Can I pay?");
});

/** Lets a finger go `rest` ms after a quick way of 50 px to the left. */
async function flick(rest: number): Promise<void> {
  await act(() => {
    finger("pointerdown", 0, 1);
    finger("pointermove", -20, 10);
    finger("pointermove", -50, 30);
    finger("pointerup", -50, 30 + rest);
  });
}

test("a mouse that was let go elsewhere, or a finger on a step that is gone, moves nothing", async () => {
  const { motion } = await open("can", { step: 1, isHeard: false });
  await drag(motion, [-8, -40]);
  await act(() => finger("pointermove", -90, 900, 0));
  await act(() => finger("pointermove", -200, 920, 0));
  await glide(motion, 900);
  expect(title()).toBe("Can I?");
  await drag(motion, [-8, -40]);
  await press("Next, without playing");
  await act(() => finger("pointermove", -150, 900));
  await letGo(-150);
  await glide(motion, 900);
  expect(title(), "one step, not two").toBe("Can I pay?");
});

test("a finger that the system takes away changes nothing, and a swipe never leaves the last step", async () => {
  const { motion, done } = await open("can", { step: 3, isHeard: true });
  await drag(motion, [8, 100]);
  await letGo(100, "pointercancel");
  await glide(motion, 900);
  expect(title()).toBe("Can I pay by scanning a QR code?");
  await drag(motion, [-8, -300]);
  await letGo(-300);
  await glide(motion, 900);
  expect(title()).toBe("Can I pay by scanning a QR code?");
  expect(done).toEqual([]);
});

test("a clip that waited for the words plays when a swipe gives them back", async () => {
  const { audio, motion } = await open("can", { step: 0, isHeard: true });
  await press("Next");
  await glide(motion, 100);
  await drag(motion, [-8, -30]);
  await letGo(-30);
  expect(audio.started).toEqual([]);
  await glide(motion, 1200);
  expect(audio.started).toHaveLength(1);
});

test("the ball rides on the moving words, and a word that changes its row is another row for it", async () => {
  const { audio, motion } = await open("can", { step: 3, isHeard: true });
  await press("Play");
  await sound(audio, motion);
  expect(ride()).toBe("riding");
  await drag(motion, [8, 40]);
  await glide(motion, 32);
  const ball = document.querySelector('[data-slot="ball"]')?.getBoundingClientRect();
  const line = document.querySelector('[data-slot="step-line"]')?.getBoundingClientRect();
  expect(ball?.top).toBeGreaterThan(line?.top ?? 0);
  await letGo(40);
});

test("with less motion the words stand in their places at once and the clip starts at once", async () => {
  const { audio } = await open(
    "can",
    { step: 0, isHeard: true },
    { motion: new FakeRideMotion(true) },
  );
  await press("Next");
  expect(said()).toEqual(["dâai", "mái"]);
  expect(audio.started).toHaveLength(1);
  await drag(new FakeRideMotion(), [-8, -90]);
  expect(title()).toBe("Can I?");
  await letGo(-90);
  expect(title()).toBe("Can I pay?");
});

test("when the clip has to start in the tap, the new word is there at once and the ball joins later", async () => {
  const { audio, motion } = await open(
    "can",
    { step: 0, isHeard: true },
    { soundStarts: "in-the-tap" },
  );
  await press("Next");
  expect([audio.prepared.length, audio.started.length]).toEqual([0, 1]);
  await glide(motion, 10);
  expect(said()).toEqual(["dâai", "mái"]);
  await sound(audio, motion, 100);
  expect(ride()).toBe("home");
  await glide(motion, 200);
  await sound(audio, motion, 400);
  expect(ride()).toBe("riding");
});

test("a screen reader hears a step after its clip, or at once when nothing plays", async () => {
  const { audio, motion } = await open("can");
  expect(spoken()).toBe("");
  await press("Play");
  await act(() => audio.finish());
  expect(spoken()).toBe("Can. Step 1 of 4. dâai, falling tone. Next.");
  await glide(motion, 310);
  await press("Next");
  await glide(motion, 540);
  expect(spoken(), "not over the Thai").toBe("");
  await act(() => audio.finish());
  expect(spoken()).toContain("Can I? Step 2 of 4.");
  await press("Step 1, Can");
  await glide(motion, 700);
  expect(spoken(), "at once").toContain("Can. Step 1 of 4.");
});

test("a step that was looked at in silence is said again after its clip", async () => {
  const { audio, motion } = await open("can");
  await press("Next, without playing");
  await glide(motion, 900);
  expect(spoken()).toContain("Step 2 of 4");
  await press("Play");
  expect(spoken(), "nothing speaks over the clip").toBe("");
  await act(() => audio.finish());
  expect(spoken()).toContain("Step 2 of 4");
});

test("a known word keeps its colour and its stroke in every step", async () => {
  const { motion } = await open("can");
  const first = lookOf("dâai");
  for (const next of ["Can I?", "Can I pay?", "Can I pay by scanning a QR code?"]) {
    await press("Next, without playing");
    await glide(motion, 100);
    expect(lookOf("dâai"), `on the way to “${next}”`).toEqual(first);
    await glide(motion, 800);
    expect(lookOf("dâai"), `at “${next}”`).toEqual(first);
  }
});

test("kâ that becomes ká stays the same element", async () => {
  const { audio, motion } = await open("eat", { step: 2, isHeard: true }, { voice: "female" });
  const polite = word("kâ");
  await press("Next");
  await glide(motion, 700);
  expect(word("ká")).toBe(polite);
  const meaning = document.querySelectorAll('[data-slot="step-meanings"][data-step="3"] li');
  expect(meaning[said().length - 1]?.className, "its meaning is in ink").toContain("font-medium");
  await act(() => audio.finish());
  expect(spoken()).toContain("ká, now high tone, polite word.");
  expect(said().at(-1)).toBe("ká");
});

test("only the last step has Save, More and the replies", async () => {
  const { motion } = await open("can", { step: 2, isHeard: false });
  expect(extras()).toEqual([0, 0, 0]);
  await press("Next, without playing");
  await glide(motion, 700);
  expect(extras()).toEqual([1, 1, 1]);
  await page.getByRole("button", { name: "More" }).click();
  await expect.element(page.getByRole("button", { name: "Show to a local" })).toBeVisible();
});

interface OpenOptions {
  motion?: FakeRideMotion;
  soundStarts?: SoundStart;
  voice?: Voice;
}

interface Opened {
  readonly audio: FakeAudioPlayer;
  readonly motion: FakeRideMotion;
  /** Gets an entry when Next leaves the last step. */
  readonly done: readonly string[];
}

async function open(
  id: string,
  opensAt: OpenStep = { step: 0, isHeard: false },
  {
    motion = new FakeRideMotion(),
    soundStarts = "with-the-words",
    voice: first = "male",
  }: OpenOptions = {},
): Promise<Opened> {
  const buildUp = await loaded(id);
  const audio = new FakeAudioPlayer();
  const slower = createSlowerStore();
  const done: string[] = [];
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: function Screen() {
          const [voice, setVoice] = useState<Voice>(first);
          return (
            <BuildUpScreen
              buildUp={buildUp}
              topic={{ id: "greetings", title: "Greetings" }}
              following="Where are you off to?"
              audio={audio}
              slower={slower}
              voices={{
                voice,
                onVoiceChange: setVoice,
                replyVoice: "female",
                onReplyVoiceChange: () => {},
              }}
              save={{
                isSaved: false,
                moves: false,
                message: undefined,
                toggle: () => {},
                keep: () => {},
              }}
              motion={motion}
              soundStarts={soundStarts}
              opensAt={opensAt}
              onDone={() => done.push("done")}
            />
          );
        },
      },
    ],
  });
  await pageReady(() => said().length > 0);
  return { audio, motion, done };
}

function names(): readonly (string | null)[] {
  const buttons = document.querySelectorAll('section[aria-label="Player"] button');
  return [...buttons].slice(1).map((button) => button.ariaLabel);
}

function extras(): readonly number[] {
  return [
    page.getByRole("button", { name: "Save phrase" }).elements().length,
    page.getByRole("button", { name: "More" }).elements().length,
    page.getByRole("button", { name: /^They may say/ }).elements().length,
  ];
}

function title(): string | null | undefined {
  return document.querySelector("h1")?.textContent;
}

function places(): ReadonlyMap<string, DOMRect> {
  return new Map(seenWords().map((one) => [spellingOf(one), one.getBoundingClientRect()]));
}

/** Whether every word that is in both stands in the same place, to half a pixel. */
function near(now: ReadonlyMap<string, DOMRect>, before: ReadonlyMap<string, DOMRect>): boolean {
  return [...before].every(([name, { x, y }]) => {
    const place = now.get(name);
    return place !== undefined && Math.abs(place.x - x) < 0.5 && Math.abs(place.y - y) < 0.5;
  });
}

/** The colour of a word, and the shape of its stroke. */
function lookOf(spelling: string): readonly (string | null | undefined)[] {
  const syllable = word(spelling).querySelector("[data-tone]");
  const stroke = syllable?.querySelector('[data-slot="tone-stroke"] path');
  return [syllable && getComputedStyle(syllable).color, stroke?.getAttribute("d")];
}

function isSeen(element: Element | null): boolean {
  return element !== null && getComputedStyle(element).opacity !== "0";
}
