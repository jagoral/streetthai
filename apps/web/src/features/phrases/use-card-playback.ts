import { useEffect, useEffectEvent, useState } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { PhraseCards } from "./use-phrase-cards.ts";

export interface CardPlaybackOptions {
  playback: ClipPlayback;
  /** The id of the phrase, where one screen shows several after each other. */
  id?: string | undefined;
  /** Whether the card of the line is not loaded. */
  isMissing: boolean;
  cards: Pick<PhraseCards, "isWaiting" | "retry">;
}

/**
 * The playback of a line whose card may still be missing. Play then asks for the card again and plays it
 * when it comes. When it does not come, the line has failed like a clip that does not load. Another phrase
 * ends the wait.
 */
export function useCardPlayback({
  playback,
  id = "line",
  isMissing,
  cards,
}: CardPlaybackOptions): ClipPlayback {
  const [asked, setAsked] = useState<string | undefined>(undefined);
  const isAsked = asked === id;
  const playNow = useEffectEvent(() => {
    setAsked(undefined);
    playback.toggle();
  });
  useEffect(() => {
    if (isAsked && !isMissing) playNow();
  }, [isAsked, isMissing]);
  useEffect(() => () => setAsked(undefined), [id]);

  if (!isMissing) return playback;
  return {
    ...playback,
    status: isAsked && !cards.isWaiting ? "failed" : "idle",
    toggle() {
      setAsked(id);
      cards.retry();
    },
  };
}
