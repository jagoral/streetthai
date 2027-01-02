import type { WordLine } from "@streetthai/content";
import type { Clip, Move } from "@streetthai/talk";
import { createContext, use } from "react";
import type { SaidBefore } from "../daily-talk/speaker-card.tsx";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";
import type { Shot } from "./camera.ts";
import type { StoryNow } from "./scenes.ts";
import { startingLarge } from "./talk-world.ts";
import type { Talk } from "./use-talk.ts";

/** What every screen of a visit needs from the page. */
export interface Stage {
  readonly talk: Talk;
  readonly voice: TalkVoice;
  readonly story: StoryNow;
  readonly shot: Shot;
  readonly speaking: "aloud" | "quietly" | "never";
  readonly onCanTalk: (canTalk: boolean) => void;
  /** The moment whose card says "AI voice". */
  readonly firstCardAt: number | undefined;
  readonly send: (move: Move) => void;
  /** A voice is over. The page moves the focus then, and counts the sounds that didn't come, where `end` tells it. */
  readonly onHeard: (end?: LineEnd) => void;
  /** Moves the focus to the first words, for a second view of the same moment. */
  readonly focusWords: () => void;
}

const StageContext = createContext<Stage | undefined>(undefined);

export const StageProvider = StageContext.Provider;

export function useStage(): Stage {
  const stage = use(StageContext);
  if (stage === undefined) throw new NoStageError();
  return stage;
}

/**
 * The line of a clip with its English, which is `means` where the situation changes it. A visit has only lines that were
 * recorded, so it is there.
 */
export function lineOf(
  { lines }: Pick<Talk, "lines">,
  { line, voice }: Clip,
  means?: string,
): SaidBefore {
  const found = lines.find(line, voice);
  if (found === undefined) throw new LineGoneError(line);
  const { spoken, meaning } = found;
  const shown: WordLine = spoken;
  return { line: shown, meaning: startingLarge(means ?? meaning) };
}

class NoStageError extends Error {
  constructor() {
    super("A screen of a talk stands outside of the page that runs it");
    this.name = "NoStageError";
  }
}

class LineGoneError extends Error {
  constructor(line: string) {
    super(`The visit has the line ${line}, and the library no longer does`);
    this.name = "LineGoneError";
  }
}
