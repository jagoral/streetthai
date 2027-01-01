import { createContentCatalog, type TalkLine, type Voice } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { designTokensCss } from "@streetthai/ui";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll } from "vitest";
import type { PlaceView } from "../src/features/daily-talk/place.tsx";
import { createTalkSwitches, type TalkSwitches } from "../src/features/daily-talk/talk-switches.ts";
import { useTalkVoice, type TalkVoice } from "../src/features/daily-talk/talk-voice.ts";
import globalCss from "../src/styles.css?inline";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { mapStorage } from "./map-storage.ts";
import { loadFonts } from "./screen-checks.ts";
import { resetText } from "./zoom-text.ts";

const ids = [
  "like-it-a-lot",
  "brought-you-something",
  "hello",
  "order-khao-pad-shrimp",
  "order-khao-pad-chicken",
  "im-good#2",
  "say-that-again",
  "thank-you",
  "word-banana",
  "came-for-the-food#2",
] as const;
const { find } = await createContentCatalog("user-testing", committedLibrary).loadTalkLines(ids);

/** A recorded line of the library, in the woman's voice unless another one is named. */
export function talkLine(id: (typeof ids)[number], voice: Voice = "female"): TalkLine {
  const line = find(id, voice);
  if (line === undefined) throw new Error(`nobody recorded ${id}`);
  return line;
}

/** The views of the drawings. */
export const views = {
  wall: { zoom: 1.33, x: 0.7, y: 0.44, height: 340 },
  desk: { zoom: 1.35, x: 0.66, y: 0.36, height: 300 },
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

const unmounts: (() => void)[] = [];

/** Loads the styles and the fonts, and clears the page after each test. Call it once per test file. */
export function useTalkPage(): void {
  beforeAll(async () => {
    const style = document.createElement("style");
    style.textContent = `${designTokensCss}${globalCss}`;
    document.head.append(style);
    await loadFonts();
  });
  afterEach(() => {
    for (const unmount of unmounts.splice(0)) unmount();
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
  const show = (next: (voice: TalkVoice) => ReactNode) =>
    flushSync(() => root.render(<Voiced world={world} part={next} />));
  show(part);
  unmounts.push(() => {
    root.unmount();
    container.remove();
  });
  return show;
}

interface VoicedProps {
  world: TalkWorld;
  part: (voice: TalkVoice) => ReactNode;
}

function Voiced({ world: { audio, clock, switches }, part }: VoicedProps) {
  return part(useTalkVoice(audio, switches, clock));
}
