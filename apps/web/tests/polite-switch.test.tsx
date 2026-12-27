import type { SpokenLine, Voice } from "@streetthai/content";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { DishDesktop } from "../src/features/food/dish-desktop.tsx";
import { HomeStage } from "../src/features/home/home-stage.tsx";
import { PhraseStage } from "../src/features/phrases/phrase-stage.tsx";
import { PriceDrillStage } from "../src/features/price-drill/price-drill-stage.tsx";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { StageWords } from "../src/stage/stage-words.tsx";
import {
  centreOf,
  expectAtRest,
  expectNear,
  expectPhase,
  mountScreen,
  phraseCard,
  playTo,
  pointAt,
  slot,
  sound,
  useRidePage,
} from "./ball-ride-harness.tsx";
import { packDish } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { homeSource } from "./home-source.ts";
import { toPhrases } from "./prices-exit.ts";
import { packPrices } from "./price-content.ts";
import { changeTheirVoice, choosePoliteWord } from "./screen-checks.ts";
import { topicCatalog } from "./topic-library.ts";
import { unmixed } from "./random-from.ts";

const howMuch = phraseCard("how-much");
const takeaway = phraseCard("takeaway");
const [firstReply] = howMuch.replyVariants;
const [firstPrice] = packPrices();
if (firstReply === undefined || firstPrice === undefined) throw new Error("the pack is too small");

const openings: Opening[] = [];

useRidePage([1280, 800]);

beforeEach(async () => {
  await setReducedMotion("no-preference");
  openings.length = 0;
  document.addEventListener("animationstart", record);
});

afterEach(async () => {
  document.removeEventListener("animationstart", record);
  await setReducedMotion("reduce");
});

interface SwitchCase {
  readonly name: string;
  readonly screen: (props: ScreenProps) => ReactNode;
  readonly key?: string;
  readonly lines: Partial<Record<Voice, SpokenLine>>;
  readonly choose: () => Promise<void>;
}

const switches: readonly SwitchCase[] = [
  { name: "Home", screen: Home, lines: howMuch.lines, choose: press("kâ") },
  { name: "Phrases", screen: Phrase, lines: howMuch.lines, choose: inMenu },
  {
    name: "a reply",
    screen: Phrase,
    key: "1",
    lines: firstReply.lines,
    choose: () => changeTheirVoice("Female"),
  },
  { name: "Food", screen: Food, lines: packDish("pad-thai").sentences, choose: press("kâ") },
  { name: "Prices", screen: Prices, key: "4", lines: firstPrice.lines, choose: press("Female") },
];

test.each(switches)(
  "on $name another voice opens the last word alone, and the rest stands still",
  async ({ screen: Screen, key, lines, choose }) => {
    const props = { audio: new FakeAudioPlayer(), motion: new FakeRideMotion(true) };
    mountScreen(() => <Screen {...props} />);
    await expect.element(page.getByRole("button", { name: /^Play/ }).first()).toBeVisible();
    if (key !== undefined) await userEvent.keyboard(key);
    await expect.poll(shownWords).toEqual(wordsOf(lines.male));
    const last = shownWords().length - 1;
    await openingEnds();
    const before = parts();
    openings.length = 0;

    await choose();
    await expect.poll(shownWords).toEqual(wordsOf(lines.female));
    await expect.poll(() => opened("words-rise")).toContain(last);
    await expect.poll(() => opened("line-draw")).toContain(last);
    expect(opened("words-rise")).toEqual([last]);
    expect(opened("line-draw")).toEqual([last]);
    const after = parts();
    expect(after.slice(0, last)).toEqual(before.slice(0, last));
    for (const [index, { word, stroke }] of after.entries()) {
      expect(word === before[index]?.word, `word ${index}`).toBe(index !== last);
      expect(stroke === before[index]?.stroke, `stroke ${index}`).toBe(index !== last);
    }
  },
);

test("another phrase opens in full, also the words it shares with the one before", async () => {
  mountScreen(() => <Home audio={new FakeAudioPlayer()} motion={new FakeRideMotion()} />);
  const every = [0, 1, 2, 3, 4];
  await expect.poll(() => opened("line-draw")).toEqual(every);
  await page.getByRole("button", { name: "kâ" }).click();
  await expect.poll(() => opened("line-draw")).toEqual([...every, 4]);
  openings.length = 0;

  await page.getByRole("button", { name: "Next phrase" }).click();
  const words = wordsOf(takeaway.lines.female);
  await expect.poll(shownWords).toEqual(words);
  const all = [...words.keys()];
  await expect.poll(() => opened("line-draw")).toEqual(all);
  expect(opened("words-rise")).toEqual(all);
});

test("words that move to a second row do not open again", async () => {
  const { male } = phraseCard("leave-at-lobby").lines;
  mountScreen(() => (
    <div data-testid="space" style={{ width: 1100, height: 320, display: "flex" }}>
      <StageWords syllables={male.syllables} thai={male.thai} largest={72} largestInTwoRows={56} />
    </div>
  ));
  await expect.poll(() => opened("line-draw")).toContain(male.syllables.length - 1);
  await openingEnds();
  expect(rows()).toBe(1);
  openings.length = 0;

  const space = page.getByTestId("space").element();
  if (space instanceof HTMLElement) space.style.width = "560px";
  await expect.poll(rows).toBe(2);
  expect(openingAnimations()).toEqual([]);
  expect(openings).toEqual([]);
});

test("a switch while the clip plays stops it, and Play rides the new line", async () => {
  const props = { audio: new FakeAudioPlayer(), motion: new FakeRideMotion() };
  const { audio, motion } = props;
  const { male, female } = howMuch.lines;
  mountScreen(() => <Home {...props} />);
  await expect.poll(shownWords).toEqual(wordsOf(male));
  await userEvent.keyboard(" ");
  await expectPhase("waiting");
  sound({ audio, motion, line: male });
  playTo({ audio, motion, line: male, position: 0.8 });
  await expectPhase("riding");

  await page.getByRole("button", { name: "kâ" }).click();
  await expect.poll(shownWords).toEqual(wordsOf(female));
  await expectPhase("home");
  expectAtRest(motion);
  expect(audio.clipTime()).toBeUndefined();

  await userEvent.keyboard(" ");
  await expectPhase("waiting");
  expect(audio.started).toEqual([male.clip?.url, female.clip?.url]);
  sound({ audio, motion, line: female });
  playTo({ audio, motion, line: female, position: 0.8 });
  await expectPhase("riding");
  expectNear(centreOf(slot("ball")), pointAt(female, 0.8), 2);
});

test("a switch while the ball flies home, and quick ones after it, end on the word that is shown", async () => {
  const props = { audio: new FakeAudioPlayer(), motion: new FakeRideMotion() };
  const { audio, motion } = props;
  const { male, female } = howMuch.lines;
  mountScreen(() => <Home {...props} />);
  await expect.poll(shownWords).toEqual(wordsOf(male));
  await userEvent.keyboard(" ");
  await expectPhase("waiting");
  sound({ audio, motion, line: male });
  playTo({ audio, motion, line: male, position: 0.8 });
  await expectPhase("riding");
  audio.finish();
  await expectPhase("returning");

  for (const name of ["kâ", "kráp", "kâ", "kráp", "kâ"]) {
    await page.getByRole("button", { name }).click();
  }
  await expect.poll(shownWords).toEqual(wordsOf(female));
  await expectPhase("home");
  expectAtRest(motion);
  await userEvent.keyboard(" ");
  expect(audio.started).toEqual([male.clip?.url, female.clip?.url]);
});

interface Opening {
  readonly name: string;
  readonly index: number;
}

interface ScreenProps {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
}

function Home({ audio, motion }: ScreenProps) {
  const [voice, setVoice] = useState<Voice>("male");
  const [slower] = useState(createSlowerStore);
  const [focusReturn] = useState(createFocusReturn);
  return (
    <HomeStage
      {...homeSource(topicCatalog)}
      first={howMuch}
      audio={audio}
      slower={slower}
      voice={voice}
      asksVoice
      onVoiceChange={setVoice}
      focusReturn={focusReturn}
      memory={createStageMemory()}
      motion={motion}
    />
  );
}

function Phrase({ audio, motion }: ScreenProps) {
  const [voice, onVoiceChange] = useState<Voice>("male");
  const [replyVoice, onReplyVoiceChange] = useState<Voice>("male");
  const [memory] = useState(createStageMemory);
  const [slower] = useState(createSlowerStore);
  return (
    <PhraseStage
      memory={memory}
      card={howMuch}
      audio={audio}
      slower={slower}
      voices={{ voice, onVoiceChange, replyVoice, onReplyVoiceChange }}
      motion={motion}
    />
  );
}

function Food({ audio, motion }: ScreenProps) {
  const [voice, setVoice] = useState<Voice>("male");
  const [slower] = useState(createSlowerStore);
  const [memory] = useState(createStageMemory);
  const dish = packDish("pad-thai");
  return (
    <>
      <DishDesktop
        dishes={[dish]}
        dish={dish}
        audio={audio}
        slower={slower}
        voice={voice}
        memory={memory}
        motion={motion}
      />
      <button type="button" onClick={() => setVoice("female")}>
        kâ
      </button>
    </>
  );
}

function Prices({ audio, motion }: ScreenProps) {
  const [memory] = useState(createStageMemory);
  return (
    <PriceDrillStage
      prices={packPrices()}
      audio={audio}
      memory={memory}
      random={unmixed}
      exit={toPhrases}
      motion={motion}
    />
  );
}

function setReducedMotion(value: "reduce" | "no-preference") {
  return cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}

function record({ target, animationName }: AnimationEvent): void {
  const syllable = target instanceof Element ? target.closest("[data-tone]") : null;
  const index = syllables().findIndex((candidate) => candidate === syllable);
  if (index >= 0) openings.push({ name: animationName, index });
}

/** The words that opened, from left to right. Those that start in one frame report in any order. */
function opened(name: string): number[] {
  return openings
    .filter((opening) => opening.name === name)
    .map(({ index }) => index)
    .toSorted((one, other) => one - other);
}

function syllables(): Element[] {
  return [...document.querySelectorAll('[data-slot="stage-words"] [data-tone]')];
}

function rows(): number {
  return document.querySelectorAll('[data-slot="stage-row"]').length;
}

function parts() {
  return syllables().map((syllable) => ({
    word: syllable.querySelector('[data-slot="tone-syllable-text"]'),
    stroke: syllable.querySelector('[data-slot="tone-stroke"]'),
  }));
}

function shownWords(): string[] {
  return parts().map(({ word }) => word?.firstChild?.textContent ?? "");
}

function wordsOf(line: SpokenLine | undefined): string[] {
  return line?.syllables.map(({ soundSpelling }) => soundSpelling) ?? [];
}

function openingAnimations(): Animation[] {
  return syllables()
    .flatMap((syllable) => syllable.getAnimations({ subtree: true }))
    .filter(
      (animation) =>
        animation instanceof CSSAnimation && openingNames.includes(animation.animationName),
    );
}

/**
 * Waits one more frame, because `finished` comes before the browser reports the start of an animation that a
 * late frame has jumped over.
 */
async function openingEnds(): Promise<void> {
  await Promise.all(openingAnimations().map(({ finished }) => finished));
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

const openingNames = ["words-rise", "line-draw"];

function press(name: string): () => Promise<void> {
  return () => page.getByRole("button", { name, exact: true }).click();
}

async function inMenu(): Promise<void> {
  await page.getByRole("button", { name: "More" }).click();
  await choosePoliteWord("female");
}
