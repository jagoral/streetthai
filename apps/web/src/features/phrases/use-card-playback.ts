import { useEffect, useEffectEvent, useState } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { PhraseCards } from "./use-phrase-cards.ts";

export interface CardPlaybackOptions {
  playback: ClipPlayback;
  /** Whether the card of the line is not loaded. */
  isMissing: boolean;
  cards: Pick<PhraseCards, "isWaiting" | "retry">;
}

/**
 * The playback of a line whose card may still be missing. Play then asks for the card again and plays it
 * when it comes. When it does not come, the line has failed like a clip that does not load.
 */
export function useCardPlayback({ playback, isMissing, cards }: CardPlaybackOptions): ClipPlayback {
  const [isAsked, setIsAsked] = useState(false);
  const playNow = useEffectEvent(() => {
    setIsAsked(false);
    playback.toggle();
  });
  useEffect(() => {
    if (isAsked && !isMissing) playNow();
  }, [isAsked, isMissing]);

  if (!isMissing) return playback;
  return {
    ...playback,
    status: isAsked && !cards.isWaiting ? "failed" : "idle",
    toggle() {
      setIsAsked(true);
      cards.retry();
    },
  };
}
