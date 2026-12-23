import type { ClipTime } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ClipPlaybackError, type AudioPlayer } from "./audio-player.ts";

export interface ClipPlaybackOptions {
  audio: AudioPlayer;
  /** The clip to play. Without one the playback stays idle. */
  url: string | undefined;
  /** Starts the clip as soon as the component mounts, and again when `url` changes. */
  autoPlay?: boolean;
}

export type ClipPlaybackStatus = "idle" | "playing" | "failed";

/** One Audio Clip as a screen plays it. The functions are stable while `audio` and `url` are. */
export interface ClipPlayback {
  /** `playing` from the tap, also before the sound starts. `failed` when the clip cannot load. */
  readonly status: ClipPlaybackStatus;
  /** Plays the clip, or stops it when it is playing. The latest tap always wins. */
  readonly toggle: () => void;
  /** `AudioPlayer.clipTime` of this clip, `undefined` while another clip or none plays. */
  readonly clipTime: () => ClipTime | undefined;
}

/**
 * Plays one Audio Clip and follows its status. Changing the clip or leaving the screen stops it, and
 * a clip that another one replaced becomes idle.
 */
export function useClipPlayback({
  audio,
  url,
  autoPlay = false,
}: ClipPlaybackOptions): ClipPlayback {
  const current = useRef<Run | undefined>(undefined);
  const [shown, setShown] = useState<ShownStatus>({ url, status: "idle" });

  const toggle = useCallback(() => {
    if (url === undefined) return;
    if (current.current === undefined) {
      start(audio, url, current, setShown);
      return;
    }
    stop(audio, current);
    setShown({ url, status: "idle" });
  }, [audio, url]);

  const clipTime = useCallback(
    () => (current.current?.url === url ? audio.clipTime() : undefined),
    [audio, url],
  );

  useEffect(() => {
    if (autoPlay && url !== undefined) start(audio, url, current, setShown);
    return () => stop(audio, current);
  }, [audio, url, autoPlay]);

  return { status: shown.url === url ? shown.status : "idle", toggle, clipTime };
}

interface Run {
  readonly url: string;
}

interface ShownStatus {
  readonly url: string | undefined;
  readonly status: ClipPlaybackStatus;
}

function start(
  audio: AudioPlayer,
  url: string,
  current: RefObject<Run | undefined>,
  show: (shown: ShownStatus) => void,
): void {
  const run = { url };
  current.current = run;
  const settle = (status: ClipPlaybackStatus) => {
    if (current.current !== run) return;
    current.current = undefined;
    show({ url, status });
  };
  show({ url, status: "playing" });
  audio.play(url).then(
    () => settle("idle"),
    (error) => settle(error instanceof ClipPlaybackError ? "failed" : "idle"),
  );
}

function stop(audio: AudioPlayer, current: RefObject<Run | undefined>): void {
  if (current.current === undefined) return;
  current.current = undefined;
  audio.stop();
}
