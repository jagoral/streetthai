import type { WordLine } from "@streetthai/content";
import type { PicturedWord } from "@streetthai/content/word-pictures";
import type { Clip, Move } from "@streetthai/talk";
import { createContext, use } from "react";
import type { LettersTold } from "../daily-talk/letters-told.ts";
import type { SaidBefore } from "../daily-talk/speaker-card.tsx";
import type { TurnFoot } from "../daily-talk/talk-foot.tsx";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";
import type { Answering } from "../acts/use-act-after-voice.ts";
import type { Acting } from "../acts/use-acting.ts";
import type { MovedPictures } from "../acts/use-line-picture.ts";
import type { Shot } from "./camera.ts";
import type { StoryNow } from "./scenes.ts";
import { startingLarge } from "../daily-talk/talk-text.ts";
import type { Talk } from "./use-talk.ts";

/** What every screen of a visit needs from the page. */
export interface TalkNow {
  readonly talk: Talk;
  readonly voice: TalkVoice;
  readonly lettersTold: LettersTold;
  /** Somebody is speaking now, or the Learner hears a line. */
  readonly isVoiceHeard: boolean;
  readonly story: StoryNow;
  readonly shot: Shot;
  /** The gecko comes in with the picture of his wall, and nobody speaks before he has made a few steps. */
  readonly isGeckoComing: boolean;
  /** The Learner speaks before the voice is over, or even before it began. */
  readonly onHush: () => void;
  /** What the words of a line do in the picture that stands there now, and nothing where no word does anything. */
  readonly actingOf: (id: string, line: WordLine) => Acting | undefined;
  /** The word of a line whose Moving Picture stands beside it, where no word does anything in the place itself. */
  readonly picturedIn: (id: string, line: WordLine) => PicturedWord | undefined;
  /** The Moving Pictures that have moved by themselves in this visit. */
  readonly moved: MovedPictures;
  /** The word of somebody else's line that is acted there after their voice. */
  readonly answeringTo: (id: string) => Answering | undefined;
  readonly speaking: TurnFoot["speaking"];
  readonly onCanTalk: (canTalk: boolean) => void;
  /** The moment whose card says "AI voice". */
  readonly firstCardAt: number | undefined;
  readonly send: (move: Move) => void;
  /** The line that the Learner chose last, where it didn't fit. The next page names it beside the one that does. */
  readonly choseInstead: Clip | undefined;
  /** A voice is over. The page moves the focus then, and counts the sounds that didn't come, where `end` tells it. */
  readonly onHeard: (end?: LineEnd) => void;
  /** Moves the focus to the first words, for a second view of the same moment. */
  readonly focusWords: () => void;
}

const TalkNowContext = createContext<TalkNow | undefined>(undefined);

export const TalkNowProvider = TalkNowContext.Provider;

export function useTalkNow(): TalkNow {
  const now = use(TalkNowContext);
  if (now === undefined) throw new OutsideTalkError();
  return now;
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

class OutsideTalkError extends Error {
  constructor() {
    super("A screen of a talk stands outside of the page that runs it");
    this.name = "OutsideTalkError";
  }
}

class LineGoneError extends Error {
  constructor(line: string) {
    super(`The visit has the line ${line}, and the library no longer does`);
    this.name = "LineGoneError";
  }
}
