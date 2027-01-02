import { noPlaces } from "../src/features/topics/places.ts";
import type { Voice } from "@streetthai/content";
import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { BuildUpDesktop } from "../src/features/build-up/build-up-desktop.tsx";
import type { OpenStep } from "../src/features/steps/use-open-step.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createStageMemory, type StageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import {
  act,
  glide,
  key,
  left,
  loaded,
  press,
  ride,
  said,
  seenWords,
  sound,
  spoken,
  word,
} from "./build-up-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { pageReady } from "./page-changed.ts";
import { choosePoliteWord, saidAfterSound } from "./screen-checks.ts";
import { free } from "./topic-page.tsx";

useRidePage([1280, 800]);

test("Space plays and stops, and Enter does what the button Next does, with the glide and the sound", async () => {
  const { audio, motion } = await open("can");
  expect(buttons()).toEqual(["Play, Space", "Next, without playing, Enter"]);
  await key(" ");
  expect(audio.started).toHaveLength(1);
  await key(" ");
  expect(buttons()).toEqual(["Play, Space", "Next, Enter"]);
  await glide(motion, 310);
  const known = word("dâai");
  await key("Enter");
  expect(title()).toBe("Can I?");
  await glide(motion, 540);
  expect(audio.started).toHaveLength(2);
  expect(word("dâai")).toBe(known);
  expect(buttons()).toEqual(["Stop, Space", "Next, without playing, Enter"]);
});

test("in the list a Build-up stands under the title of its Scene, as on the page of the Topic", async () => {
  await open("can");
  const row = page
    .getByRole("link", { name: /^Build a sentence with/ })
    .first()
    .element();
  const topic = buildUpCatalog.topics.find(({ scenes }) =>
    scenes.some(({ buildUps }) => buildUps.some(({ id }) => id === "can")),
  );
  const scene = topic?.scenes.find(({ buildUps }) => buildUps.some(({ id }) => id === "can"));
  const titles = [...(row.closest("nav") ?? document).querySelectorAll("h2")].filter(
    (heading) => (heading.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
  );
  expect(titles.at(-1)?.textContent).toBe(scene?.title);
});

test("while Next has the focus, Space plays the step and skips nothing", async () => {
  const { audio, motion } = await open("can");
  const first = title();
  document.querySelector<HTMLElement>('button[aria-keyshortcuts="Enter"]')?.focus();
  await userEvent.keyboard(" ");
  await glide(motion, 700);
  expect(title()).toBe(first);
  expect(audio.started).toHaveLength(1);
});

test("Enter before a step was heard goes on in silence, and opens the Scene from the last step", async () => {
  const { audio, motion, done } = await open("can");
  for (const next of ["Can I?", "Can I pay?", "Can I pay by scanning a QR code?"]) {
    await key("Enter");
    await glide(motion, 700);
    expect(title()).toBe(next);
  }
  expect(audio.started).toEqual([]);
  expect(done).toEqual([]);
  await key("Enter");
  expect(done).toEqual(["done"]);
});

test("a mouse click on a stroke at the top leaves the focus, so that the keys still work", async () => {
  const { audio, motion } = await open("can");
  await key("Enter");
  await glide(motion, 700);
  const stroke = document.querySelector('[data-slot="trail"] button') ?? document.body;
  const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
  expect(stroke.dispatchEvent(down), "the focus stays where it was").toBe(false);
  await key(" ");
  expect(audio.started).toHaveLength(1);
});

test("Enter goes on and on after a step back by keyboard", async () => {
  const { motion } = await open("can");
  await key("Enter");
  await glide(motion, 700);
  document.querySelector<HTMLElement>('[data-slot="trail"] button')?.focus();
  await act(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.click();
  });
  for (const next of ["Can I?", "Can I pay?"]) {
    await glide(motion, 700);
    await key("Enter");
    expect(title()).toBe(next);
  }
});

test("a held Enter on a button of the player works once", async () => {
  await open("can");
  const next = document.querySelector(
    'section[aria-label="Player"] button[aria-keyshortcuts="Enter"]',
  );
  const held = { key: "Enter", bubbles: true, cancelable: true, repeat: true };
  expect(next?.dispatchEvent(new KeyboardEvent("keydown", { ...held, repeat: false }))).toBe(true);
  expect(next?.dispatchEvent(new KeyboardEvent("keydown", held)), "no click follows").toBe(false);
});

test("a reply that is chosen in the glide does not open the way out before the words stand", async () => {
  const { motion, done } = await open("can", { step: 2, isHeard: false });
  await key("Enter");
  await glide(motion, 100);
  await key("1");
  await key("Enter");
  expect(done).toEqual([]);
  await glide(motion, 700);
  await key("Enter");
  expect(done).toEqual(["done"]);
});

test("Left and Right show the other steps at once and in silence, and stop at both ends", async () => {
  const { audio, done } = await open("can", { step: 2, isHeard: true });
  await key(" ");
  await key("ArrowLeft");
  expect([title(), said()]).toEqual(["Can I?", ["dâai", "mái"]]);
  expect(audio.stops).toBeGreaterThan(0);
  await key("ArrowLeft");
  await key("ArrowLeft");
  expect(title()).toBe("Can");
  for (let step = 0; step < 5; step += 1) await key("ArrowRight");
  expect(title()).toBe("Can I pay by scanning a QR code?");
  expect(said()).toEqual(["sà-gɛɛn", "jàai", "dâai", "mái", "kráp"]);
  expect(done).toEqual([]);
  expect(audio.started).toHaveLength(1);
});

test("the words fill one row of the stage, and the finished sentence has the size and place of its phrase", async () => {
  const { motion } = await open("can", { step: 2, isHeard: false });
  expect(sizes()).toEqual([114]);
  expect(rowsOfWords()).toBe(1);
  const before = left(word("mái"));
  await key("Enter");
  await glide(motion, 60);
  expect(left(word("mái")), "it is on its way").not.toBe(before);
  await glide(motion, 700);
  expect(sizes()).toEqual([56]);
  expect(rowsOfWords()).toBe(1);
  const heading = document.querySelector("h2[data-title]")?.getBoundingClientRect();
  const line = document.querySelector('[data-slot="step-line"]')?.getBoundingClientRect();
  expect((line?.top ?? 0) - (heading?.bottom ?? 0)).toBeCloseTo(18, 0);
});

test.each([
  [1024, 768],
  [1280, 640],
])("in a window of %i by %i px words, meanings and cards stay apart", async (width, height) => {
  await page.viewport(width, height);
  await open("can", { step: 3, isHeard: false });
  const cards = [...document.querySelectorAll('[data-trade="card"]')];
  const meanings = [...document.querySelectorAll('[data-slot="step-meanings"][data-step="3"] li')];
  const bottom = Math.max(...meanings.map((one) => one.getBoundingClientRect().bottom));
  expect(cards).toHaveLength(2);
  expect(cards[0]?.getBoundingClientRect().top).toBeGreaterThan(bottom);
  for (const one of seenWords()) {
    expect(one.getBoundingClientRect().right).toBeLessThanOrEqual(width);
  }
});

test("the last step has Save, Show to a local and two replies, and the other steps have none of them", async () => {
  const { motion } = await open("can", { step: 2, isHeard: false });
  expect(extras()).toEqual([0, 0, 0]);
  await key("1");
  expect(title()).toBe("Can I pay?");
  await key("Enter");
  await glide(motion, 700);
  expect(extras()).toEqual([1, 1, 2]);
  expect(page.getByRole("button", { name: "Word meanings" }).elements()).toEqual([]);
  expect(page.getByText("Tip").elements()).toEqual([]);
});

test("W does nothing in a Build-up and leaves the setting of the phrases alone", async () => {
  const { memory } = await open("can", { step: 3, isHeard: true });
  await key("w");
  expect(memory.wordByWord).toBe(false);
  expect(said()).toHaveLength(5);
});

test("1 trades the sentence for the first reply, which plays, and 1 again brings the sentence back", async () => {
  const { audio, motion, done } = await open("can", { step: 3, isHeard: false });
  await key("1");
  expect(title()).toBe("You can scan right here");
  expect(audio.started).toHaveLength(1);
  expect(buttons()).toEqual(["Stop, Space", "Next phrase, Enter"]);
  expect(card(0)).toBe("You say: Can I pay by scanning a QR code?");
  await key(" ");
  expect(buttons()).toEqual(["Play, Space", "Next phrase, Enter"]);
  await key("1");
  expect(title()).toBe("Can I pay by scanning a QR code?");
  expect(audio.started).toHaveLength(2);
  await sound(audio, motion);
  expect(ride()).toBe("riding");
  await key("2");
  expect(title()).toBe("I only take cash");
  await key("Enter");
  expect(done).toEqual(["done"]);
});

test("a screen reader hears which reply is large, after its Thai", async () => {
  const { audio } = await open("can", { step: 3, isHeard: true });
  await key("2");
  expect(title()).toBe("I only take cash");
  expect(saidAfterSound()).toBe("");
  await act(() => audio.finish());
  await expect.poll(saidAfterSound).toBe("They may say: I only take cash");
  expect(spoken(), "no second voice").toBe("");
});

test("a reply chosen while the sentence is still arriving is not talked over", async () => {
  const { audio, motion } = await open("can", { step: 2, isHeard: true });
  await key("Enter");
  await glide(motion, 100);
  await key("1");
  expect(audio.started).toHaveLength(1);
  await glide(motion, 1000);
  expect(audio.started).toHaveLength(1);
  expect(title()).toBe("You can scan right here");
});

test("another polite word in the middle of the glide leaves a player that works", async () => {
  const { audio, motion, done } = await open("can", { step: 2, isHeard: true });
  await key("Enter");
  await glide(motion, 250);
  await sayKa();
  await glide(motion, 1000);
  await key(" ");
  expect(audio.started).toHaveLength(2);
  await act(() => audio.finish());
  await glide(motion, 310);
  await key("Enter");
  expect(done).toEqual(["done"]);
});

test("the step before opens with its own words when a reply stands large", async () => {
  await open("can", { step: 3, isHeard: true }, { startWithReply: 0 });
  expect(title()).toBe("You can scan right here");
  await key("ArrowLeft");
  expect([title(), said()]).toEqual(["Can I pay?", ["jàai", "dâai", "mái"]]);
  await key("ArrowRight");
  expect(title()).toBe("Can I pay by scanning a QR code?");
});

test("a step back by key takes the focus from what goes away to the large button", async () => {
  await open("can", { step: 3, isHeard: true });
  document.querySelector<HTMLElement>('[data-trade="card"]')?.focus();
  await key("ArrowLeft");
  expect(document.activeElement?.ariaLabel).toBe("Play");
});

test("the row of the open Build-up plays and stops it", async () => {
  const { audio } = await open("can");
  const row = document.querySelector<HTMLElement>("[data-open]");
  expect(row?.ariaLabel).toBe("Build a sentence with “can”, open");
  await act(() => row?.click());
  expect(audio.started).toHaveLength(1);
  await act(() => row?.click());
  expect(buttons()[0]).toBe("Play, Space");
});

test("a clip that cannot play says so, and Next takes the ink", async () => {
  const { audio } = await open("can");
  await key(" ");
  await act(() => audio.fail(new ClipPlaybackError("no clip")));
  expect(document.querySelector("[role=alert]")?.textContent).toContain("This clip didn't play.");
  expect(buttons()).toEqual(["Play, Space", "Next, Enter"]);
});

test("another polite word asks to be heard again", async () => {
  await open("can", { step: 3, isHeard: true });
  expect(said().at(-1)).toBe("kráp");
  await sayKa();
  expect(said().at(-1)).toBe("ká");
  expect(buttons()[0]).toBe("Play, Space");
});

test("a press by mouse keeps the keys of the stage, and a screen reader hears the step once", async () => {
  const { audio } = await open("can");
  await press("Play");
  await act(() => audio.finish());
  expect(spoken()).toBe("Can. Step 1 of 4. dâai, falling tone. Next.");
});

interface OpenOptions {
  startWithReply?: number;
}

interface Opened {
  readonly audio: FakeAudioPlayer;
  readonly motion: FakeRideMotion;
  readonly memory: StageMemory;
  /** Gets an entry when Next leaves the last step. */
  readonly done: readonly string[];
}

async function open(
  id: string,
  opensAt: OpenStep = { step: 0, isHeard: false },
  { startWithReply }: OpenOptions = {},
): Promise<Opened> {
  const buildUp = await loaded(id);
  const topic = buildUpCatalog.topics.find((one) => one.id === buildUp.summary.topicId);
  if (topic === undefined) throw new Error(`the fixture has no Topic for ${id}`);
  const [audio, motion, memory] = [
    new FakeAudioPlayer(),
    new FakeRideMotion(),
    createStageMemory(),
  ];
  const slower = createSlowerStore();
  const done: string[] = [];
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: function Screen() {
          const [voice, setVoice] = useState<Voice>("male");
          return (
            <div className="pl-24">
              <BuildUpDesktop
                buildUp={buildUp}
                topic={topic}
                following="Where are you off to?"
                places={noPlaces}
                access={free}
                memory={memory}
                focusReturn={createFocusReturn()}
                audio={audio}
                slower={slower}
                voices={{
                  voice,
                  onVoiceChange: setVoice,
                  replyVoice: "male",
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
                soundStarts="with-the-words"
                opensAt={opensAt}
                startWithReply={startWithReply}
                onDone={() => done.push("done")}
              />
            </div>
          );
        },
      },
    ],
  });
  await pageReady(() => document.querySelector('[data-slot="step-line"]') !== null);
  return { audio, motion, memory, done };
}

async function sayKa(): Promise<void> {
  await page.getByRole("button", { name: "More" }).click();
  await choosePoliteWord("female");
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
}

/** The word sizes that can be seen, in px. */
function sizes(): readonly number[] {
  return [...new Set(seenWords().map((one) => Number.parseFloat(getComputedStyle(one).fontSize)))];
}

function rowsOfWords(): number {
  return new Set(seenWords().map((one) => Math.round(one.getBoundingClientRect().top))).size;
}

/** The two buttons that play and go on, each with its key. */
function buttons(): readonly string[] {
  const all = document.querySelectorAll('section[aria-label="Player"] button');
  return [...all]
    .slice(0, 2)
    .map((button) => `${button.ariaLabel}, ${button.getAttribute("aria-keyshortcuts")}`);
}

function extras(): readonly number[] {
  return [/^Save/, "Show to a local", /^They may say/].map(
    (name) => page.getByRole("button", { name }).elements().length,
  );
}

function card(index: number): string | null | undefined {
  return document.querySelectorAll('[data-trade="card"]')[index]?.ariaLabel;
}

function title(): string | null | undefined {
  return document.querySelector("h2[data-title]")?.textContent;
}
