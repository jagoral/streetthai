import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";

export interface SpokenLinesOptions {
  readonly audio: AudioPlayer;
  /** The clips in the order they are said. */
  readonly urls: readonly string[];
  readonly playbackRate: number;
  /** Hears that all of them were said to the end. */
  readonly onHeard?: () => void;
}

/** Several clips that play as one. */
export interface SpokenLines extends ClipPlayback {
  /** Which of the clips is on, from 0, while they play. */
  readonly at: number | undefined;
}

/** Plays several clips one after the other as one, such as an order and what the Learner asks for after it. */
export function useSpokenLines({
  audio,
  urls,
  playbackRate,
  onHeard,
}: SpokenLinesOptions): SpokenLines {
  const [at, setAt] = useState<number | undefined>(undefined);
  const playback = useClipPlayback({
    audio,
    url: urls[at ?? 0],
    autoPlay: at !== undefined,
    turn: at ?? 0,
    playbackRate,
    onEnd() {
      const next = (at ?? 0) + 1;
      setAt(next < urls.length ? next : undefined);
      if (next >= urls.length) onHeard?.();
    },
    onBroken: (reason) => {
      if (reason === "stopped") setAt(undefined);
    },
  });
  const hasFailed = playback.status === "failed";
  const isPlaying = at !== undefined && !hasFailed;

  function stop() {
    setAt(undefined);
    playback.stop();
  }

  function toggle() {
    if (isPlaying) return stop();
    if (at === 0) return playback.toggle();
    playback.prepare(urls[0]);
    setAt(0);
  }

  return {
    ...playback,
    at: isPlaying ? at : undefined,
    status: hasFailed ? "failed" : isPlaying ? "playing" : "idle",
    toggle,
    stop,
  };
}
