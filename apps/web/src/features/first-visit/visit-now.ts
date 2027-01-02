import type { Voice } from "@streetthai/content";
import { createContext, use } from "react";
import type { LettersTold } from "../daily-talk/letters-told.ts";
import type { TurnFoot } from "../daily-talk/talk-foot.tsx";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import type { FirstVisit, VisitEvent } from "./visit-run.ts";
import type { VisitLines } from "./visit-lines.ts";

/** What every screen of the first visit needs from its page. */
export interface VisitOnPage {
  readonly visit: FirstVisit;
  readonly lines: VisitLines;
  /** How people are heard here. */
  readonly voice: TalkVoice;
  /** The voice of the Learner's own lines. Before they have chosen a polite word it is the woman's. */
  readonly own: Voice;
  readonly lettersTold: LettersTold;
  readonly speaking: TurnFoot["speaking"];
  readonly hasSignal: boolean;
  readonly send: (event: VisitEvent) => void;
  readonly onCanTalk: (canTalk: boolean) => void;
  /** "Other soup": back to the two bowls. */
  readonly onOtherSoup: () => void;
  readonly onHeardNothing: () => void;
  /** A voice is over, so the focus can go to the words. */
  readonly onHeard: () => void;
}

const VisitContext = createContext<VisitOnPage | undefined>(undefined);

export const VisitProvider = VisitContext.Provider;

export function useVisitNow(): VisitOnPage {
  const now = use(VisitContext);
  if (now === undefined) throw new OutsideVisitError();
  return now;
}

class OutsideVisitError extends Error {
  constructor() {
    super("A screen of the first visit stands outside of its page");
    this.name = "OutsideVisitError";
  }
}
