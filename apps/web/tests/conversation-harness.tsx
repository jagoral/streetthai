import type { FirstConversation, StallTalk, Voice } from "@streetthai/content";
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
  showsPriceCurves?: boolean;
  readonly motion?: FakeRideMotion;
  readonly wordMotion?: LandingMotion;
  readonly soundStarts?: SoundStart;
  readonly voice?: Voice;
  readonly choices?: Partial<Choices>;
  readonly conversation?: FirstConversation;
  /** The talk at the stall, in the place of the first conversation. */
  readonly talk?: StallTalk;
  readonly isWide?: boolean;
  readonly firstRound?: number;
  readonly isGreeted?: boolean;
}

export interface Opened {
  readonly audio: FakeAudioPlayer;
  readonly motion: FakeRideMotion;
  readonly log: readonly string[];
  readonly kept: readonly Choices[];
}

/** Opens the talk at the drinks stall. */
export function openTalk(
  place: Place,
  talk: StallTalk | undefined,
  options: OpenOptions = {},
): Promise<Opened> {
  if (talk === undefined) throw new Error("the library has no talk at the stall");
  return openConversation(place, { ...options, talk });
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
    talk,
    isWide = false,
    firstRound = 0,
    isGreeted = false,
    showsPriceCurves = false,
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
            showsPriceCurves={showsPriceCurves}
            conversation={talk ?? conversation}
            voice={learner}
            audio={audio}
            motion={motion}
            wordMotion={wordMotion}
            soundStarts={soundStarts}
            firstPlace={place}
            firstRound={firstRound}
            firstChoices={firstChoices}
            isWide={isWide}
            isGreeted={isGreeted}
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
