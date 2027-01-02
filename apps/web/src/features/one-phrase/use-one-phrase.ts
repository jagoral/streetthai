import type { PhraseLine, TopicPhrase } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { useSlower } from "../../audio/slower-store.ts";
import { useRepliesAhead } from "../../audio/use-clips-ahead.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { useShow } from "../lines/show-line.tsx";
import { useLearnerLinesStore } from "../lines/use-learner-lines.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";

/** What the keys of an open phrase do. */
export interface OnePhrase {
  readonly line: PhraseLine;
  /** What the keys are called for. */
  readonly label: string;
  readonly playback: ClipPlayback;
  readonly ride: BallRide;
  /** Holds the Thai out. It grows from the button that was pressed. */
  readonly holdOut: (button: HTMLElement) => void;
}

/** Plays and shows the line of an open phrase, which then counts as used lately. With `playsAtOnce` it plays as the page opens. */
export function useOnePhrase(
  card: TopicPhrase,
  voices: PhraseVoices,
  playsAtOnce = false,
): OnePhrase {
  const { audio, slower } = useRouteContext({ from: "__root__" });
  const isSlower = useSlower(slower);
  const { note } = useLearnerLinesStore();
  const show = useShow();
  const { id, meaning } = card;
  const line = card.lines[voices.voice];
  const url = line.clip?.url;
  const [firstUrl] = useState(url);
  const clip = useClipPlayback({
    audio,
    url,
    autoPlay: playsAtOnce && url !== undefined && url === firstUrl,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback: clip, line, carry: audio });
  useRepliesAhead(audio, card, voices);
  const { toggle } = clip;
  const play = useCallback(() => {
    note(id);
    toggle();
  }, [id, note, toggle]);
  return {
    line,
    label: `Play: ${meaning}`,
    playback: { ...clip, toggle: play },
    ride,
    holdOut(button) {
      clip.stop();
      note(id);
      show({ id, meaning, heard: line }, button);
    },
  };
}
