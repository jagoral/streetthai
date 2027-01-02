import type { TopicPhrase } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useCallback } from "react";
import { useShow } from "../lines/show-line.tsx";
import { useLearnerLinesStore } from "../lines/use-learner-lines.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { useAtReplies } from "../phrases/use-at-replies.ts";
import { useLargeLine, type LargeLine } from "../phrases/use-large-line.ts";

/** The large line of an open phrase, the own one or an answer, and what the keys do. */
export interface OnePhrase extends Omit<LargeLine, "close"> {
  /** What the keys are called for. */
  readonly label: string;
  /** Holds the Thai of the own line out, also while an answer is large. It grows from the button that was pressed. */
  readonly holdOut: (button: HTMLElement) => void;
}

/** Plays and shows the lines of an open phrase, whose own line then counts as used lately. With `playsAtOnce` it plays as the page opens. The address of the replies opens it with the first one large. */
export function useOnePhrase(
  card: TopicPhrase,
  voices: PhraseVoices,
  playsAtOnce = false,
): OnePhrase {
  const { audio, slower } = useRouteContext({ from: "__root__" });
  const { note } = useLearnerLinesStore();
  const show = useShow();
  const { id, meaning } = card;
  const { reply, line, playback, ride, choose } = useLargeLine({
    card,
    voices,
    audio,
    slower,
    motion: undefined,
    opensWithReply: useAtReplies(),
    playsAtOnce,
  });
  const isOwn = reply === undefined;
  const { toggle } = playback;
  const play = useCallback(() => {
    if (isOwn) note(id);
    toggle();
  }, [id, isOwn, note, toggle]);
  return {
    reply,
    line,
    label: isOwn ? `Play: ${meaning}` : "Play their line",
    playback: { ...playback, toggle: play },
    ride,
    choose(next, at) {
      if (next === undefined) note(id);
      choose(next, at);
    },
    holdOut(button) {
      playback.stop();
      note(id);
      show({ id, meaning, heard: card.lines[voices.voice] }, button);
    },
  };
}
