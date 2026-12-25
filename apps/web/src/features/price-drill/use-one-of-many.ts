import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";

export interface OneOfMany {
  /** The clip that was played last. */
  readonly playback: ClipPlayback;
  /** The id of the clip that was played last. */
  readonly last: string | undefined;
  /** The playback of one clip in the list, idle unless it was played last. */
  readonly playbackOf: (id: string) => ClipPlayback;
  /** Plays a clip, or stops it when it is playing. */
  readonly toggle: (id: string, url: string | undefined) => void;
}

/** A list of clips of which one plays at a time. */
export function useOneOfMany(audio: AudioPlayer): OneOfMany {
  const [chosen, setChosen] = useState<ChosenClip | undefined>(undefined);
  const playback = useClipPlayback({ audio, url: chosen?.url, autoPlay: true });
  return {
    playback,
    last: chosen?.id,
    playbackOf: (id) => (chosen?.id === id ? playback : silent),
    toggle(id, url) {
      if (url === undefined) return;
      if (chosen?.id === id) playback.toggle();
      else setChosen({ id, url });
    },
  };
}

interface ChosenClip {
  readonly id: string;
  readonly url: string;
}

const silent: ClipPlayback = {
  status: "idle",
  toggle: () => undefined,
  stop: () => undefined,
  prepare: () => undefined,
  clipTime: () => undefined,
};
