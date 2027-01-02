import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ToneSyllables } from "../src/components/tone-syllables.tsx";
import { slowerRate } from "../src/components/slower-toggle.tsx";
import type { SaidPageEvent } from "../src/features/daily-talk/said-page.tsx";
import type { TurnFootEvent } from "../src/features/daily-talk/talk-foot.tsx";
import type { TalkVoice } from "../src/features/daily-talk/talk-voice.ts";
import type { LineEnd } from "../src/features/daily-talk/use-line-voice.ts";
import type { TurnPhase } from "../src/features/daily-talk/voice-dots.tsx";
import { boxOf, expectInSightByTab } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import {
  allowMotion,
  expectStarted,
  fingerOn,
  finishClip,
  mountTalk,
  pass,
  soundTo,
  talkLine,
  talkWorld,
  useTalkPage,
} from "./talk-harness.tsx";
import { AnswerPage, LikePage, type LineHelp } from "./talk-pages.tsx";

useTalkPage();

const speak = page.getByRole("button", { name: "Speak" });
const done = page.getByRole("button", { name: "Done" });
const help = page.getByRole("button", { name: "Help" });
const like = talkLine("like-it-a-lot");
const sentence = page.getByRole("heading", { name: like.meaning });
const urls = {
  like: like.spoken.clip?.url,
  mango: talkLine("im-good#2").spoken.clip?.url,
  again: talkLine("say-that-again").spoken.clip?.url,
};

type TurnEvent = TurnFootEvent | SaidPageEvent | ({ readonly type: "line" } & LineEnd);

interface EveningProps {
  voice: TalkVoice;
  onEvent: (event: TurnEvent) => void;
}

function Evening({ voice, onEvent }: EveningProps) {
  const [step, setStep] = useState<"turn" | "sounds">("turn");
  const [phase, setPhase] = useState<TurnPhase>("ready");
  const [shownHelp, setShownHelp] = useState<LineHelp>("none");
  const [slowerTaps, setSlowerTaps] = useState(0);
  const [missed, setMissed] = useState<number>();

  if (step === "sounds") {
    return (
      <LikePage
        voice={voice}
        onEvent={(event) => {
          onEvent(event);
          if (event.type !== "missed") return;
          setMissed(event.word);
          setPhase("ready");
          setStep("turn");
        }}
      />
    );
  }
  return (
    <AnswerPage
      voice={voice}
      phase={phase}
      help={shownHelp}
      missed={missed}
      slowerTaps={slowerTaps}
      onEvent={(event) => {
        onEvent(event);
        switch (event.type) {
          case "began":
            setPhase("speaking");
            break;
          case "tooShort":
            setPhase("tooShort");
            break;
          case "said":
          case "unsaid":
            if (missed === undefined) setStep("sounds");
            else setPhase("heard");
            break;
          case "readyAgain":
            setPhase("ready");
            break;
          case "help":
            setShownHelp(shownHelp === "none" ? "meaning" : "whole");
            break;
          case "slower":
            setSlowerTaps(slowerTaps + 1);
            break;
          case "canTalk":
          case "done":
        }
      }}
      onHeard={(end) => onEvent({ type: "line", ...end })}
    />
  );
}

async function openEvening() {
  await page.viewport(390, 844);
  const world = talkWorld();
  const events: TurnEvent[] = [];
  mountTalk(world, (voice) => <Evening voice={voice} onEvent={(event) => events.push(event)} />);
  await expectStarted(world, 1);
  return { world, events };
}

test("rule 7: the first tap on Help gives the English, and the second one the voice and the whole line", async () => {
  const { world } = await openEvening();
  expect(world.audio.started).toEqual([urls.mango]);
  await finishClip(world);
  await expect.element(sentence).not.toBeInTheDocument();

  await help.click();
  await expect.element(sentence).toBeVisible();
  expect(document.querySelector('[data-slot="talk-words"]')).toBeNull();
  expect(world.audio.started).toEqual([urls.mango]);

  await help.click();
  await expectStarted(world, 2);
  expect(world.audio.started.at(-1)).toBe(urls.like);
  expect(wordsShown()).toEqual(["chɔ̂ɔp", "mâak", "kâ"]);
  await expect.element(help).not.toBeInTheDocument();

  await finishClip(world);
  await page.getByRole("button", { name: "Slower" }).click();
  await expectStarted(world, 3);
  expect(world.audio.started.at(-1)).toBe(urls.like);
  expect(world.audio.speed).toBe(slowerRate);
});

test("rule 9: a missed word and the line once more are still one turn with one result", async () => {
  const { world, events } = await openEvening();
  await sayIt(world, 1200);
  await expectStarted(world, 2);
  await finishClip(world);

  await page.getByRole("button", { name: /^mâak/ }).click();
  expect(events.filter(({ type }) => type === "missed")).toEqual([]);
  pass(world, 1000);
  await expect.element(page.getByText("Once more, with mâak. Tell her:")).toBeVisible();
  await sayIt(world, 1200);
  await expectStarted(world, 3);
  await finishClip(world);

  await expect
    .poll(() => events.at(-1), { interval: 4 })
    .toEqual({ type: "line", hasFailed: false });
  expect(events.filter(({ type }) => type !== "began")).toEqual([
    { type: "said", ms: 1200 },
    { type: "heard", hasFailed: false },
    { type: "missed", word: 1 },
    { type: "said", ms: 1200 },
    { type: "line", hasFailed: false },
  ]);
});

test("rule 24: after 15 seconds of speaking the last dot is still empty", async () => {
  const { world } = await openEvening();
  const finger = fingerOn(speak);
  await finger.down();
  pass(world, 100);
  await finger.up();
  await expect.element(done).toBeVisible();

  pass(world, 15_000);
  await expect.poll(filledDots, { interval: 4 }).toBe(15);
  pass(world, 4000);
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(filledDots()).toBe(15);
  expect(dots()).toHaveLength(16);
});

test("while the Learner speaks the voice stops, the buttons beside go, and nothing moves", async () => {
  const { world } = await openEvening();
  soundTo(world, talkLine("im-good#2").spoken, 0.3);
  const before = placesOfParts();

  const finger = fingerOn(speak);
  await finger.down();
  await expect.element(done).toBeVisible();
  expect(world.audio.clipTime()).toBeUndefined();
  for (const name of ["Help", "I can't talk here"]) {
    await expect.element(page.getByRole("button", { name })).not.toBeInTheDocument();
  }
  expect(placesOfParts()).toEqual(before);

  pass(world, 400);
  await finger.up();
  pass(world, 300);
  await finger.down();
  await finger.up();
  await expect
    .element(page.getByRole("status"))
    .toHaveTextContent("That was very short. Say the whole sentence.");
  await expect.element(help).toBeVisible();
  expect(placesOfParts().slice(0, 1)).toEqual(before.slice(0, 1));
  expect(placesOfParts().slice(2)).toEqual(before.slice(2));
  await expectStarted(world, 2);
  expect(world.audio.started.at(-1)).toBe(urls.again);
});

test("the dots become the line while the voice says it, syllable by syllable", async () => {
  await page.viewport(390, 844);
  const world = talkWorld();
  const ends: LineEnd[] = [];
  mountTalk(world, (voice) => (
    <AnswerPage voice={voice} phase="heard" missed={1} onHeard={(end) => ends.push(end)} />
  ));
  await expectStarted(world, 1);
  expect(voices()).toEqual(["ahead", "ahead", "ahead"]);
  expect(document.querySelectorAll('[data-slot="bending-dot"]')).toHaveLength(16);

  const { starts = [] } = like.spoken.clip?.timing ?? {};
  for (const [syllable, start] of starts.entries()) {
    soundTo(world, like.spoken, start + 0.06);
    await expect.poll(() => voices()[syllable], { interval: 4 }).not.toBe("ahead");
    expect(voices().slice(syllable + 1)).not.toContain("past");
  }
  await finishClip(world);

  await expect.poll(voices, { interval: 4 }).toEqual(["past", "past", "past"]);
  expect(document.querySelectorAll('[data-slot="bending-dot"]')).toHaveLength(0);
  await expect.poll(() => ends, { interval: 4 }).toEqual([{ hasFailed: false }]);
});

test("once more with a missed word says what to do, and a screen reader hears only that word", async () => {
  await page.viewport(390, 844);
  const world = talkWorld();
  const show = mountTalk(world, (voice) => <AnswerPage voice={voice} missed={1} />);
  const dotsOf = page.getByText("mâak, very much, falling tone");
  await expect.element(dotsOf).toBeInTheDocument();
  const wholeLines = [...document.querySelectorAll('[lang="th"]')];
  expect(wholeLines.filter((whole) => whole.closest('[aria-hidden="true"]') === null)).toEqual([]);
  const before = boxOf(document.querySelector("h1") ?? document.body);

  show((voice) => <AnswerPage voice={voice} missed={1} phase="speaking" />);
  await expect
    .element(page.getByText("Let go, or tap once more, when you have said it.").last())
    .toBeVisible();
  expect(boxOf(document.querySelector("h1") ?? document.body)).toEqual(before);
});

test("the dots leave the row in which they counted, and lie down along the tone lines", async () => {
  await allowMotion();
  await page.viewport(390, 844);
  const world = talkWorld();
  const show = mountTalk(world, (voice) => <AnswerPage voice={voice} phase="speaking" />);
  const row = dots().map((dot) => Math.round(boxOf(dot).left));
  await holdAnimations();

  show((voice) => <AnswerPage voice={voice} phase="heard" />);
  const starts = bendingDots();
  expect(starts.map(({ left }, at) => Math.abs(left - (row[at] ?? 0)) <= 3)).not.toContain(false);
  expect(new Set(starts.map(({ top }) => Math.round(top))).size).toBe(1);
  for (const animation of document.getAnimations()) animation.finish();
  expect(new Set(bendingDots().map(({ top }) => Math.round(top))).size).toBeGreaterThan(3);
});

test("the line ends as the tone lines of every other line in the app", async () => {
  await page.viewport(390, 844);
  const world = talkWorld();
  mountTalk(world, (voice) => <AnswerPage voice={voice} help="whole" />);
  const { syllables } = like.spoken;
  await expect.poll(() => strokes("talk-words").length, { interval: 4 }).toBe(syllables.length);
  const drawn = strokes("talk-words");
  mountTalk(world, () => (
    <div data-slot="as-today">
      <ToneSyllables syllables={syllables} ring={false} />
    </div>
  ));

  expect(drawn).toEqual(strokes("as-today"));
});

test("a turn goes on with the keyboard alone", async () => {
  const { world, events } = await openEvening();
  await finishClip(world);

  await expectInSightByTab(help);
  await userEvent.keyboard("{Enter}");
  await expect.element(sentence).toBeVisible();
  await expectInSightByTab(speak);
  await userEvent.keyboard("{Enter}");
  pass(world, 1200);
  await userEvent.keyboard("{Enter}");
  await expectInSightByTab(page.getByRole("button", { name: "Go on" }));
  await userEvent.keyboard("{Enter}");

  expect(events.map(({ type }) => type)).toEqual(["help", "began", "said", "go"]);
});

type Box = ReturnType<typeof boxOf>;

async function sayIt(world: Parameters<typeof pass>[0], ms: number): Promise<void> {
  const finger = fingerOn(speak);
  await finger.down();
  pass(world, 100);
  await finger.up();
  pass(world, ms - 100);
  await finger.down();
  await finger.up();
}

function dots(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="voice-dot"]')].filter((dot) =>
    dot.checkVisibility({ visibilityProperty: true }),
  );
}

function bendingDots(): readonly Box[] {
  return [...document.querySelectorAll('[data-slot="bending-dot"]')].map(boxOf);
}

function placesOfParts(): readonly (Box | null)[] {
  return ["h1", '[data-slot="speaker-card"]', '[data-slot="hold-to-say"]', '[data-slot="place"]']
    .map((part) => document.querySelector(part))
    .map((part) => part && boxOf(part));
}

function filledDots(): number {
  return dots().filter((dot) => dot.getAttribute("data-filled") === "true").length;
}

function voices(): readonly (string | null)[] {
  return [...document.querySelectorAll('[data-slot="talk-syllable"]')]
    .filter((syllable) => syllable.checkVisibility({ visibilityProperty: true }))
    .map((syllable) => syllable.getAttribute("data-voice"));
}

function wordsShown(): readonly (string | null)[] {
  return [
    ...document.querySelectorAll('[data-slot="talk-words"] [data-slot="tone-syllable-text"]'),
  ].map(({ textContent }) => textContent);
}

function strokes(slot: string): readonly (string | null)[] {
  return [
    ...document.querySelectorAll(
      `[data-slot="${slot}"] [data-slot="tone-stroke"] > path:first-child`,
    ),
  ].map((path) => path.getAttribute("d"));
}
