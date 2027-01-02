import type { SpokenLine } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, expect, onTestFinished } from "vitest";
import { cdp, type Locator } from "vitest/browser";
import type { PlaceView } from "../src/features/daily-talk/place-view.ts";
import { createTalkSwitches, type TalkSwitches } from "../src/features/daily-talk/talk-switches.ts";
import { useTalkVoice, type TalkVoice } from "../src/features/daily-talk/talk-voice.ts";
import globalCss from "../src/styles.css?inline";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { mapStorage } from "./map-storage.ts";
import { loadFonts } from "./screen-checks.ts";
import { touch } from "./touch.ts";
import { resetText } from "./zoom-text.ts";

export { talkLine } from "./talk-lines.ts";

export const views = {
  wall: { zoom: 1.33, x: 0.7, y: 0.44, height: 340 },
  desk: { zoom: 1, x: 0.5, y: 0.36, height: 300 },
  deskWide: { zoom: 1, x: 0.66, y: 0.36, height: 340 },
  stall: { zoom: 1.2, x: 0.42, y: 0.5, height: 340 },
} as const satisfies Readonly<Record<string, PlaceView>>;

export interface TalkWorld {
  readonly audio: FakeAudioPlayer;
  readonly clock: FakeRideMotion;
  readonly switches: TalkSwitches;
  readonly storage: Map<string, string>;
}

export function talkWorld(isReduced = false): TalkWorld {
  const storage = new Map<string, string>();
  return {
    audio: new FakeAudioPlayer(),
    clock: new FakeRideMotion(isReduced),
    switches: createTalkSwitches(() => mapStorage(storage)),
    storage,
  };
}

const parts: MountedPart[] = [];

interface MountedPart {
  /** Draws it again, for which React first does everything that it put off. */
  readonly draw: () => void;
  readonly unmount: () => void;
}

/** Loads the styles and the fonts, and clears the page after each test. Call it once per test file. */
export function useTalkPage(): void {
  beforeAll(async () => {
    const style = document.createElement("style");
    style.textContent = `${designTokensCss}${globalCss}`;
    document.head.append(style);
    await loadFonts();
  });
  afterEach(() => {
    for (const { unmount } of parts.splice(0)) unmount();
    document.documentElement.classList.remove("dark");
    resetText();
  });
}

/** Shows a part of a talk, and returns what shows the next state of it in the same place. */
export function mountTalk(
  world: TalkWorld,
  part: (voice: TalkVoice) => ReactNode,
): (next: (voice: TalkVoice) => ReactNode) => void {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  let shown: ReactNode;
  const draw = () => flushSync(() => root.render(shown));
  const show = (next: (voice: TalkVoice) => ReactNode) => {
    shown = <Voiced world={world} part={next} />;
    draw();
  };
  show(part);
  parts.push({
    draw,
    unmount: () => {
      root.unmount();
      container.remove();
    },
  });
  return show;
}

/**
 * Lets time pass, with a frame at least every 20 ms. React starts to count a moment after the page shows what it
 * counts, so it catches up before the first frame, and after each one as in a browser. Throws when nothing counts.
 */
export function pass(world: TalkWorld, ms: number): void {
  expectCounting(world);
  for (let left = ms; left > 0; left -= 20) drawFrame(world, Math.min(20, left));
}

/** Nothing counts any more, so however long somebody waits, nothing happens by itself. */
export function expectStill({ clock }: TalkWorld): void {
  catchUp();
  expect(clock.running).toBe(false);
}

/** Waits until so many clips have been asked for since the start. */
export async function expectStarted({ audio }: TalkWorld, clips: number): Promise<void> {
  await expect.poll(() => audio.started, { interval: 4 }).toHaveLength(clips);
}

/** The clip that plays sounds on to a moment of it, in seconds. */
export function soundTo(world: TalkWorld, { clip }: SpokenLine, position: number): void {
  const length = clip?.timing?.length;
  if (length === undefined) throw new Error("the clip has no timing");
  expectCounting(world);
  const from = world.audio.clipTime()?.position ?? 0;
  for (let at = from; at < position; at += 0.02) {
    world.audio.setClipTime({ position: at, length });
    drawFrame(world, 20);
  }
}

/**
 * The clip that plays comes to its end, and the page hears of it. React goes on in a few renders, each of which asks for
 * the next one, and all of them are drawn here, because on a busy computer they would come too late.
 */
export async function finishClip({ audio }: TalkWorld): Promise<void> {
  audio.finish();
  await new Promise((resolve) => setTimeout(resolve));
  for (let render = 0; render < mostRenders; render += 1) catchUp();
}

const mostRenders = 6;

/** The moment of a change of the page, before React does what it puts off until after it. */
export function momentOf(isSo: () => boolean): Promise<void> {
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (!isSo()) return;
      observer.disconnect();
      resolve();
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
  });
}

/** A real finger on the middle of a control. */
export function fingerOn(control: Locator): TalkFinger {
  const { left, right, top, bottom } = control.element().getBoundingClientRect();
  const middle = { x: (left + right) / 2, y: (top + bottom) / 2 };
  return {
    down: () => touch("touchStart", [middle]),
    slip: (by) => touch("touchMove", [{ x: middle.x, y: middle.y + by }]),
    up: () => touch("touchEnd", []),
  };
}

export interface TalkFinger {
  readonly down: () => Promise<void>;
  /** Moves it down the page, in px. */
  readonly slip: (by: number) => Promise<void>;
  readonly up: () => Promise<void>;
}

/** Takes back "less motion", which every test has, until the test ends. */
export async function allowMotion(): Promise<void> {
  onTestFinished(async () => {
    await setMotion("reduce");
  });
  await setMotion("no-preference");
}

function expectCounting({ clock }: TalkWorld): void {
  catchUp();
  if (!clock.running) throw new Error("nothing counts the time that should pass");
}

function drawFrame({ clock }: TalkWorld, ms: number): void {
  clock.advance(ms);
  catchUp();
}

function catchUp(): void {
  for (const { draw } of parts) draw();
}

async function setMotion(value: "reduce" | "no-preference"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}

interface VoicedProps {
  world: TalkWorld;
  part: (voice: TalkVoice) => ReactNode;
}

function Voiced({ world: { audio, clock, switches }, part }: VoicedProps) {
  return part(useTalkVoice(audio, switches, clock));
}
