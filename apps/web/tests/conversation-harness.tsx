import type { FirstConversation, Voice } from "@streetthai/content";
import type { SoundStart } from "../src/audio/sound-start.ts";
import {
  noChoices,
  places,
  type Choices,
  type Place,
} from "../src/features/conversation/conversation-places.ts";
import { ConversationScreen } from "../src/features/conversation/conversation-screen.tsx";
import type { LandingMotion } from "../src/features/landing/landing-motion.ts";
import { mountPaths } from "./ball-ride-harness.tsx";
import { conversation as whole } from "./conversation-library.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { glide } from "./build-up-harness.tsx";
import { pageReady } from "./page-changed.ts";

export interface OpenOptions {
  readonly motion?: FakeRideMotion;
  readonly wordMotion?: LandingMotion;
  readonly soundStarts?: SoundStart;
  readonly voice?: Voice;
  readonly choices?: Partial<Choices>;
  readonly conversation?: FirstConversation;
  readonly isWide?: boolean;
  readonly isGreeted?: boolean;
  /** Whether somebody new goes through it. The words of the header are then the longest. */
  readonly isIntroduction?: boolean;
}

export interface Opened {
  readonly audio: FakeAudioPlayer;
  readonly motion: FakeRideMotion;
  readonly log: readonly string[];
  readonly kept: readonly Choices[];
}

/** Opens the conversation at a place, with the ball at rest. After that nothing moves until the test draws the frames. */
export async function openConversation(place: Place, options: OpenOptions = {}): Promise<Opened> {
  const {
    motion = new FakeRideMotion(),
    wordMotion = noWordMotion,
    soundStarts = "with-the-words",
    voice: learner = "male",
    choices = {},
    conversation = whole,
    isWide = false,
    isGreeted = false,
    isIntroduction = true,
  } = options;
  const audio = new FakeAudioPlayer();
  const log: string[] = [];
  const kept: Choices[] = [];
  const firstChoices = { ...noChoices, ...choices };
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: () => (
          <ConversationScreen
            conversation={conversation}
            voice={learner}
            audio={audio}
            motion={motion}
            wordMotion={wordMotion}
            soundStarts={soundStarts}
            firstPlace={place}
            firstChoices={firstChoices}
            isWide={isWide}
            isGreeted={isGreeted}
            isIntroduction={isIntroduction}
            onChoices={keepIn(kept)}
            onLeave={() => log.push("left")}
            onSkip={() => log.push("skipped")}
            onDone={() => log.push("home")}
          />
        ),
      },
    ],
  });
  await pageReady(() => document.querySelector('[data-slot="conversation"]') !== null);
  await document.fonts.ready;
  await glide(motion, 300);
  return { audio, motion, log, kept };
}

export function title(): string | null | undefined {
  return document.querySelector("h1")?.textContent;
}

/** What a screen reader hears now. */
export function voice(): string | null | undefined {
  return document.querySelector('[data-slot="conversation-voice"]')?.textContent;
}

/** The letters that can be seen in the large line. */
export function largeWords(): readonly string[] {
  return [...document.querySelectorAll<HTMLElement>('main section [data-glide$="-letters"]')]
    .filter((part) => getComputedStyle(part).visibility === "visible")
    .map((part) => part.textContent);
}

export interface Ball {
  readonly x: number;
  readonly y: number;
  readonly look: string | undefined;
  readonly isSeen: boolean;
}

export function ball(): Ball {
  const element = document.querySelector<HTMLElement>('main ~ [data-slot="ball"]');
  if (element === null) throw new Error("the page has no ball");
  const { left, top, width, height } = element.getBoundingClientRect();
  return {
    x: left + width / 2,
    y: top + height / 2,
    look: element.dataset["look"],
    isSeen: getComputedStyle(element).visibility === "visible",
  };
}

export const everyPlace = places;

const noWordMotion: LandingMotion = {
  reduced: () => true,
  animate: (element) => element.animate([], 0),
};

const keepers = new WeakMap<Choices[], (choices: Choices) => void>();

/** The same function on every render, as the page gives it. */
function keepIn(kept: Choices[]): (choices: Choices) => void {
  const keeper = keepers.get(kept) ?? ((choices: Choices) => void kept.push(choices));
  keepers.set(kept, keeper);
  return keeper;
}
