import type { SoundIntro, Voice } from "@streetthai/content";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import type { SoundStart } from "../src/audio/sound-start.ts";
import { SoundsScreen } from "../src/features/sounds/sounds-screen.tsx";
import { mountPaths } from "./ball-ride-harness.tsx";
import { act, finger, glide, press } from "./build-up-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { pageReady } from "./page-changed.ts";

/** How a test opens the intro. */
export interface OpenOptions {
  readonly motion?: FakeRideMotion;
  readonly soundStarts?: SoundStart;
  readonly Screen?: typeof SoundsScreen;
  readonly voice?: Voice;
  /** Changes the intro of the fixture. */
  readonly change?: (intro: SoundIntro) => SoundIntro;
}

export interface Opened {
  readonly audio: FakeAudioPlayer;
  readonly motion: FakeRideMotion;
  readonly log: readonly string[];
}

export async function open(
  firstScreen = 0,
  {
    motion = new FakeRideMotion(),
    soundStarts = "with-the-words",
    Screen = SoundsScreen,
    voice = "male",
    change = (intro) => intro,
  }: OpenOptions = {},
): Promise<Opened> {
  const intro: SoundIntro | undefined = await buildUpCatalog.getSoundIntro();
  if (intro === undefined) throw new Error("the fixture has no intro");
  const shown = change(intro);
  const audio = new FakeAudioPlayer();
  const slower = createSlowerStore();
  const log: string[] = [];
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: () => (
          <Screen
            intro={shown}
            voice={voice}
            audio={audio}
            slower={slower}
            motion={motion}
            soundStarts={soundStarts}
            firstScreen={firstScreen}
            onClose={() => log.push("closed")}
            onDone={() => log.push("done")}
          />
        ),
      },
    ],
  });
  await pageReady(() => document.querySelector("[data-word]") !== null);
  return { audio, motion, log };
}

export async function hearAll(audio: FakeAudioPlayer, motion: FakeRideMotion, words: number) {
  await press("Play");
  for (let word = 1; word < words; word += 1) {
    await act(() => audio.finish());
    await glide(motion, 450);
  }
  await act(() => audio.finish());
}

export async function pressDone(): Promise<void> {
  const button = document.querySelector<HTMLElement>('button[aria-label="Done"]');
  await act(() => {
    button?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    button?.click();
  });
}

export async function swipe(motion: FakeRideMotion, by: number): Promise<void> {
  await act(() => {
    finger("pointerdown", 0, 1, 1, wordsArea);
    finger("pointermove", by / 2, 200, 1, wordsArea);
    motion.advance(16);
    finger("pointermove", by, 400, 1, wordsArea);
    motion.advance(16);
    finger("pointerup", by, 600, 0, wordsArea);
  });
  await glide(motion, 500);
}

export const wordsArea = '[data-slot="sound-words"]';

export function names(): readonly (string | null)[] {
  return [...document.querySelectorAll<HTMLElement>('section[aria-label="Player"] button')]
    .filter((button) => button.ariaLabel !== "Slower" && button.ariaPressed === null)
    .map((button) => button.ariaLabel);
}

export function title(): string | null | undefined {
  return document.querySelector("h1")?.textContent;
}

export function wordOf(id: string): Element | null {
  return document.querySelector(`[data-word="${id}"]`);
}

export function letters(id: string): number {
  const text = wordOf(id)?.querySelector('[data-slot="tone-syllable-text"]');
  return text === null || text === undefined ? 0 : Number(getComputedStyle(text).opacity);
}

export function ball(id: string): boolean {
  const found = wordOf(id)?.querySelector('[data-slot="ball"]');
  return found !== null && found !== undefined && getComputedStyle(found).display !== "none";
}

/** Where the middle of the ball of a word is on the screen. */
export function ballLeft(id: string): number {
  const { left = 0, width = 0 } =
    wordOf(id)?.querySelector('[data-slot="ball"]')?.getBoundingClientRect() ?? {};
  return left + width / 2;
}

export function ghost(): Element | null {
  return document.querySelector('[data-slot="tone-ghost"]');
}

/** The words that the Learner is to repeat now. */
export function toRepeat(): readonly (string | undefined)[] {
  return [...document.querySelectorAll<HTMLElement>("[data-word]")]
    .filter((word) => word.querySelector('[data-to-repeat="true"]') !== null)
    .map((word) => word.dataset["word"]);
}

export function rings(): number {
  return [
    ...document.querySelectorAll('[data-screen]:not([aria-hidden="true"]) [data-slot="ring"]'),
  ].filter((ring) => getComputedStyle(ring).display !== "none").length;
}

export function tops(): readonly number[] {
  return [...document.querySelectorAll('[data-screen="2"] [data-word]')].map(
    (word) => word.getBoundingClientRect().top,
  );
}
