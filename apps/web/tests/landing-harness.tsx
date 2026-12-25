import { phraseLineSchema, type Voice } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import { useState } from "react";
import { beforeAll, onTestFinished } from "vitest";
import type { SoundStart } from "../src/audio/sound-start.ts";
import type { LandingContent } from "../src/features/landing/landing-content.ts";
import type { LandingMotion } from "../src/features/landing/landing-motion.ts";
import { LandingPage, type EarlyPress } from "../src/features/landing/landing-page.tsx";
import globalCss from "../src/styles.css?inline";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenPack } from "./frozen-pack.ts";
import { mountRoutes } from "./router-harness.tsx";
import { loadFonts } from "./screen-checks.ts";

export function useLandingStyles(): void {
  beforeAll(async () => {
    const style = document.createElement("style");
    style.textContent = `${designTokensCss}${globalCss}`;
    document.head.append(style);
    await loadFonts();
  });
}

/** A clock whose time passes only with `pass`, together with every animation of the page. */
export class HeldTime implements LandingMotion {
  #now = 0;
  readonly #sleepers = new Set<Sleeper>();
  readonly #runs: Run[] = [];
  readonly #isReduced: boolean;

  constructor(isReduced: boolean) {
    this.#isReduced = isReduced;
  }

  reduced = (): boolean => this.#isReduced;

  sleep = (ms: number): Promise<void> =>
    new Promise((wake) => {
      this.#sleepers.add({ at: this.#now + ms, wake });
    });

  animate = (element: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
    const animation = element.animate(keyframes, options);
    animation.pause();
    this.#runs.push({ animation, from: this.#now });
    return animation;
  };

  /** Moves the time forward and lets the page react to every moment on the way. */
  async pass(ms: number): Promise<void> {
    const until = this.#now + ms;
    await settled();
    for (;;) {
      const next = Math.min(...[...this.#sleepers].map(({ at }) => at));
      if (next > until) break;
      this.#moveTo(next);
      for (const sleeper of this.#sleepers) {
        if (sleeper.at > next) continue;
        this.#sleepers.delete(sleeper);
        sleeper.wake();
      }
      await settled();
    }
    this.#moveTo(until);
    await settled();
  }

  #moveTo(now: number): void {
    this.#now = now;
    for (const { animation, from } of this.#runs) {
      if (animation.playState !== "idle") animation.currentTime = now - from;
      const { endTime = 0 } = animation.effect?.getComputedTiming() ?? {};
      if (animation.playState === "paused" && now - from >= Number(endTime)) animation.finish();
    }
  }
}

export interface LandingSetup {
  voice?: Voice;
  isReduced?: boolean;
  early?: EarlyPress;
  soundStarts?: SoundStart;
  /** Lets a choice wait until `answer` is called, as while the device reads the saved word. */
  waits?: boolean;
  content?: LandingContent;
}

export function mountLanding({
  voice: first,
  isReduced = false,
  early,
  soundStarts,
  waits = false,
  content = landingContent,
}: LandingSetup = {}) {
  const audio = new FakeAudioPlayer();
  const time = new HeldTime(isReduced);
  const chosen: Voice[] = [];
  const started: number[] = [];
  let show: ((voice: Voice) => void) | undefined;

  function Page() {
    const [voice, setVoice] = useState<Voice | undefined>(first);
    show = setVoice;
    return (
      <LandingPage
        content={content}
        voice={voice}
        audio={audio}
        clock={time}
        motion={time}
        takeEarly={() => early}
        onChoose={(next) => {
          chosen.push(next);
          if (!waits) setVoice(next);
        }}
        onStart={() => started.push(1)}
        {...(soundStarts && { soundStarts })}
      />
    );
  }

  const { unmount } = mountRoutes({ initialPath: "/", routes: [{ path: "/", component: Page }] });
  onTestFinished(unmount);
  return { audio, time, chosen, started, unmount, answer: (voice: Voice) => show?.(voice) };
}

const phrase = frozenPack.phrases.find(({ id }) => id === "not-spicy");
if (phrase === undefined) throw new Error("the frozen pack has no first phrase");

export const landingContent: LandingContent = { phrase, freePhrases: 15, hasConversation: false };

/** The first phrase with the meanings of its words, which the content does not have yet. */
export const explainedContent: LandingContent = {
  freePhrases: 15,
  hasConversation: false,
  phrase: {
    ...phrase,
    lines: {
      male: phraseLineSchema.parse({ ...phrase.lines.male, wordMeanings: ["not", "spicy"] }),
      female: phraseLineSchema.parse({ ...phrase.lines.female, wordMeanings: ["not", "spicy"] }),
    },
  },
};

interface Sleeper {
  readonly at: number;
  readonly wake: () => void;
}

interface Run {
  readonly animation: Animation;
  readonly from: number;
}

/** Lets React show what a promise has changed. */
async function settled(): Promise<void> {
  for (let turn = 0; turn < 3; turn += 1) {
    await new Promise<void>((resolve) => {
      const { port1, port2 } = new MessageChannel();
      port1.addEventListener("message", () => {
        port1.close();
        resolve();
      });
      port1.start();
      port2.postMessage(0);
    });
  }
}
