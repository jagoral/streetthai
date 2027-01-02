import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ClipPlaybackError, type AudioPlayer, type ClipReading } from "./audio-player.ts";

export interface ClipPlaybackOptions {
  audio: AudioPlayer;
  /** The clip to play. Without one the playback stays idle. */
  url: string | undefined;
  /** Starts the clip as soon as the component mounts, and again when `url` or `turn` changes. */
  autoPlay?: boolean;
  /** Whether the clip loads before anybody plays it, which is what it does unless a list is long. */
  preload?: boolean;
  /** Another number starts the same clip again from its beginning, as long as `autoPlay` is on. */
  turn?: number;
  /** Playback speed with the pitch kept, 1 by default. A change reaches a clip that already plays. */
  playbackRate?: number;
  /** Called when a clip sounded to its end, and only then. */
  onEnd?: (() => void) | undefined;
  /** Called when a clip did not come to its end. Not when this component stopped it. */
  onBroken?: ((reason: ClipBreak) => void) | undefined;
}

/**
 * Why a clip did not come to its end. `failed`: it could not load. `stopped`: the browser refused or stopped it, as
 * a call does. `replaced`: something else on the screen plays now, or silenced it.
 */
export type ClipBreak = "failed" | "stopped" | "replaced";

export type ClipPlaybackStatus = "idle" | "playing" | "failed";

/** One Audio Clip as a screen plays it. The functions are stable while `audio` and `url` are. */
export interface ClipPlayback {
  /** `playing` from the tap, also before the sound starts. `failed` when the clip cannot load. */
  readonly status: ClipPlaybackStatus;
  /** Plays the clip, or stops it when it is playing. The latest tap always wins. */
  readonly toggle: () => void;
  /** Stops the clip when it is playing, or prepared. */
  readonly stop: () => void;
  /**
   * Starts a clip without sound inside a tap, by default this one, so that `toggle` or `autoPlay` can turn
   * the sound on a moment later (`AudioPlayer.prepare`). The clip that plays stops and does not count as
   * heard. Give the `url` that the tap leads to when the next render changes it.
   */
  readonly prepare: (url?: string) => void;
  /** `AudioPlayer.clipTime` of this clip, `undefined` while another clip or none plays. */
  readonly clipTime: () => ClipReading | undefined;
}

/**
 * Loads one Audio Clip when the screen shows it, plays it and follows its status. Changing the clip
 * or leaving the screen stops it, and a clip that another one replaced becomes idle.
 */
export function useClipPlayback({
  audio,
  url,
  autoPlay = false,
  preload = true,
  turn = 0,
  playbackRate = 1,
  onEnd,
  onBroken,
}: ClipPlaybackOptions): ClipPlayback {
  const current = useRef<Run | undefined>(undefined);
  const prepared = useRef<Run | undefined>(undefined);
  const rate = useRef(playbackRate);
  const ended = useRef(onEnd);
  const broken = useRef(onBroken);
  const [shown, setShown] = useState<ShownStatus>({ url, status: "idle" });

  const stop = useCallback(() => {
    release(audio, prepared);
    if (!ownsPlayer(audio, current)) return;
    release(audio, current);
    setShown({ url, status: "idle" });
  }, [audio, url]);

  const toggle = useCallback(() => {
    if (url === undefined) return;
    if (ownsPlayer(audio, current)) stop();
    else start({ audio, url, playbackRate: rate.current, current, show: setShown, ended, broken });
  }, [audio, url, stop]);

  const prepare = useCallback(
    (next = url) => {
      if (next === undefined) return;
      release(audio, current);
      setShown({ url, status: "idle" });
      const run = { url: next };
      prepared.current = run;
      lastStartedRuns.set(audio, run);
      audio.prepare(next, { playbackRate: rate.current });
    },
    [audio, url],
  );

  const clipTime = useCallback(
    () =>
      current.current?.url === url && ownsPlayer(audio, current) ? audio.clipTime() : undefined,
    [audio, url],
  );

  useEffect(() => {
    ended.current = onEnd;
    broken.current = onBroken;
  }, [onBroken, onEnd]);

  useEffect(() => {
    rate.current = playbackRate;
    if (ownsPlayer(audio, current)) audio.setPlaybackRate(playbackRate);
  }, [audio, playbackRate]);

  useEffect(() => {
    if (preload && url !== undefined) void audio.load(url);
  }, [audio, preload, url]);

  useEffect(() => {
    if (autoPlay && url !== undefined) {
      start({ audio, url, playbackRate: rate.current, current, show: setShown, ended, broken });
    } else {
      setShown((last) => (last.status === "playing" ? { url, status: "idle" } : last));
    }
    return () => release(audio, current);
  }, [audio, url, autoPlay, turn]);

  useEffect(() => () => release(audio, prepared), [audio]);

  return { status: shown.url === url ? shown.status : "idle", toggle, stop, prepare, clipTime };
}

const lastStartedRuns = new WeakMap<AudioPlayer, Run>();

interface Run {
  readonly url: string;
}

interface ShownStatus {
  readonly url: string | undefined;
  readonly status: ClipPlaybackStatus;
}

interface StartOptions {
  readonly audio: AudioPlayer;
  readonly url: string;
  readonly playbackRate: number;
  readonly current: RefObject<Run | undefined>;
  readonly show: (shown: ShownStatus) => void;
  readonly ended: RefObject<(() => void) | undefined>;
  readonly broken: RefObject<ClipPlaybackOptions["onBroken"]>;
}

function start({ audio, url, playbackRate, current, show, ended, broken }: StartOptions): void {
  const run = { url };
  current.current = run;
  lastStartedRuns.set(audio, run);
  const settle = (status: ClipPlaybackStatus) => {
    if (current.current !== run) return false;
    current.current = undefined;
    show({ url, status });
    return true;
  };
  show({ url, status: "playing" });
  audio.play(url, { playbackRate }).then(
    (end) => {
      if (!settle("idle")) return;
      if (end === "ended") ended.current?.();
      else broken.current?.("replaced");
    },
    (error) => {
      const hasFailed = error instanceof ClipPlaybackError;
      if (settle(hasFailed ? "failed" : "idle")) broken.current?.(hasFailed ? "failed" : "stopped");
    },
  );
}

function release(audio: AudioPlayer, current: RefObject<Run | undefined>): void {
  const playing = ownsPlayer(audio, current);
  current.current = undefined;
  if (playing) audio.stop();
}

function ownsPlayer(audio: AudioPlayer, { current }: RefObject<Run | undefined>): boolean {
  return current !== undefined && lastStartedRuns.get(audio) === current;
}
