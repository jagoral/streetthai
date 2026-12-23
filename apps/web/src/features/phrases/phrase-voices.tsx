import type { Voice } from "@streetthai/content";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { LearnerVoiceChoice } from "../learner/use-learner-voice.ts";

/** The two voices of one Phrase Card, shared by the card and its exchange. */
export interface PhraseVoices {
  /** Says the learner's line. */
  readonly voice: Voice;
  readonly onVoiceChange: (voice: Voice) => void;
  /** Says the Reply Variants. */
  readonly replyVoice: Voice;
  readonly onReplyVoiceChange: (voice: Voice) => void;
}

/** The voice of a vendor until the learner picks another one, the same as in price practice. */
export const DEFAULT_REPLY_VOICE: Voice = "male";

export interface PhraseVoicesProviderProps {
  /** The learner's saved voice, and how a choice on any screen saves it for the whole app. */
  learner: LearnerVoiceChoice;
  children: ReactNode;
}

/** Owns the voice of the Reply Variants, and keeps it from phrase to phrase. */
export function PhraseVoicesProvider({
  learner: { voice, choose },
  children,
}: PhraseVoicesProviderProps) {
  const [replyVoice, setReplyVoice] = useState(DEFAULT_REPLY_VOICE);
  const voices = useMemo(
    () => ({
      voice,
      onVoiceChange: choose,
      replyVoice,
      onReplyVoiceChange: setReplyVoice,
    }),
    [voice, choose, replyVoice],
  );
  return <VoicesContext value={voices}>{children}</VoicesContext>;
}

export function usePhraseVoices(): PhraseVoices {
  const voices = useContext(VoicesContext);
  if (voices === undefined) throw new MissingPhraseVoicesError();
  return voices;
}

const VoicesContext = createContext<PhraseVoices | undefined>(undefined);

class MissingPhraseVoicesError extends Error {
  constructor() {
    super("usePhraseVoices needs a PhraseVoicesProvider above it.");
    this.name = "MissingPhraseVoicesError";
  }
}
