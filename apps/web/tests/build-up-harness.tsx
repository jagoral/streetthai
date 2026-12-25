import type { LoadedBuildUp } from "@streetthai/content";
import { act as reactAct } from "react";
import { buildUpCatalog } from "./build-up-library.ts";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import type { FakeRideMotion } from "./fake-ride-motion.ts";

export async function loaded(id: string): Promise<LoadedBuildUp> {
  const buildUp = await buildUpCatalog.getBuildUp(id);
  if (buildUp === undefined) throw new Error(`the fixture has no ${id}`);
  return buildUp;
}

/** Makes a change and lets React render all that follows from it, effects too, however long that takes. */
export async function act(change: () => void): Promise<void> {
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
  await reactAct(async () => change());
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", false);
}

/** A key without the wait of a real keyboard. */
export async function key(name: string): Promise<void> {
  await act(() => {
    const target = document.activeElement ?? document.body;
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
    );
  });
}

/** A press without the 50 ms that the mouse of a real browser needs. */
export async function press(name: string): Promise<void> {
  const button = [...document.querySelectorAll<HTMLElement>("button")].find(
    (one) => one.ariaLabel === name && !one.closest("[inert]"),
  );
  if (button === undefined) throw new Error(`no button is called ${name}`);
  button.focus();
  await act(() => button.click());
}

export async function glide(motion: FakeRideMotion, ms: number): Promise<void> {
  for (let time = 0; time < ms; time += 50) {
    await act(() => {
      for (let frame = time; frame < Math.min(ms, time + 50); frame += 10) motion.advance(10);
    });
  }
}

/** Lets the clip sound for a while, so that the ball rides. */
export async function sound(
  audio: FakeAudioPlayer,
  motion: FakeRideMotion,
  ms = 200,
): Promise<void> {
  await act(() => {
    for (let time = 0; time <= ms; time += 20) {
      audio.setClipTime({ position: 0.05 + time / 1000, length: 1.2 });
      motion.advance(20);
    }
  });
}

export function spoken(): string | null | undefined {
  return document.querySelector('[data-slot="step-voice"]')?.textContent;
}

/** The Sound Spelling of the words that can be seen, in the order they are said. */
export function said(): readonly string[] {
  return seenWords().map(spellingOf);
}

export function word(spelling: string): Element {
  const found = [...document.querySelectorAll('[data-slot="step-word"]')].find(
    (one) => spellingOf(one) === spelling,
  );
  if (found === undefined) throw new Error(`no word ${spelling}`);
  return found;
}

export function seenWords(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="step-word"]')].filter(
    (one) => one.ariaHidden !== "true" && getComputedStyle(one).visibility === "visible",
  );
}

export function spellingOf(one: Element): string {
  const form = one.querySelector('[data-slot="word-form"]:not([data-aside])');
  const texts = [...(form?.querySelectorAll('[data-slot="tone-syllable-text"]') ?? [])];
  return texts.map(({ textContent }) => textContent).join("-");
}

export function left(element: Element): number {
  return element.getBoundingClientRect().left;
}

export function ride(): string | null | undefined {
  return document.querySelector('[data-slot="step-line"]')?.getAttribute("data-ride");
}

/** Moves a slow finger to each distance from where it landed. */
export async function drag(motion: FakeRideMotion, ways: readonly number[]): Promise<void> {
  await act(() => {
    finger("pointerdown", 0, 0);
    for (const [index, by] of ways.entries()) {
      finger("pointermove", by, (index + 1) * frame);
      motion.advance(frame);
    }
  });
}

export async function letGo(by: number, type = "pointerup"): Promise<void> {
  await act(() => finger(type, by, restedUntil));
}

const frame = 200;
const restedUntil = 1000;

export function finger(
  type: string,
  by: number,
  time: number,
  buttons = 1,
  area = '[data-slot="step-area"]',
): void {
  const event = new PointerEvent(type, {
    bubbles: true,
    isPrimary: true,
    pointerId: 1,
    button: 0,
    buttons: type === "pointermove" ? buttons : 0,
    clientX: 200 + by,
    clientY: 300,
  });
  Object.defineProperty(event, "timeStamp", { value: time });
  document.querySelector(area)?.dispatchEvent(event);
}
