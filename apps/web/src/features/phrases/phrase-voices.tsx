import type { Voice } from "@streetthai/content";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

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
  /** The learner's saved voice. A voice chosen on the card or in the exchange wins over it. */
  learnerVoice: Voice;
  children: ReactNode;
}

/** Owns the chosen voices, and keeps them while the learner goes between a card and its exchange. */
export function PhraseVoicesProvider({ learnerVoice, children }: PhraseVoicesProviderProps) {
  const [chosen, setChosen] = useState<Voice | undefined>(undefined);
  const [replyVoice, setReplyVoice] = useState(DEFAULT_REPLY_VOICE);
  const voice = chosen ?? learnerVoice;
  const voices = useMemo(
    () => ({
      voice,
      onVoiceChange: setChosen,
      replyVoice,
      onReplyVoiceChange: setReplyVoice,
    }),
    [voice, replyVoice],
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
