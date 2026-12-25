import type { Voice } from "@streetthai/content";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { LearnerVoiceChoice } from "../learner/use-learner-voice.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";

/** The two voices of one Phrase Card, the learner's and that of the replies. */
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
  /** Where the voice of the Reply Variants stays while the learner moves between pages. */
  memory: StageMemory;
  children: ReactNode;
}

/** Owns the voice of the Reply Variants, and keeps it from phrase to phrase. */
export function PhraseVoicesProvider({
  learner: { voice, choose },
  memory,
  children,
}: PhraseVoicesProviderProps) {
  const [replyVoice, setReplyVoice] = useState(memory.replyVoice ?? DEFAULT_REPLY_VOICE);
  const voices = useMemo(
    () => ({
      voice,
      onVoiceChange: choose,
      replyVoice,
      onReplyVoiceChange: (next: Voice) => {
        memory.replyVoice = next;
        setReplyVoice(next);
      },
    }),
    [voice, choose, replyVoice, memory],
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
