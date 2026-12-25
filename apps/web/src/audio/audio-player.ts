import type { ClipTime } from "@streetthai/content";
import { createPartPlayer, type ClipPart, type PartPlayer } from "./part-player.ts";

/**
 * Plays one Audio Clip at a time. Injected from the composition root (`router.tsx`) through the
 * router context key `audio`, so tests pass a fake instead of touching real media.
 */
export interface AudioPlayer {
  /**
   * Loads the clip at `url` into memory, so that `play` starts it without waiting for the network.
   * Call it when a screen shows a clip. It never rejects: a clip that cannot load now is loaded by
   * `play`.
   */
  load(url: string): Promise<void>;
  /**
   * Stops any clip that is playing, then plays the clip at `url` from its start. Resolves when the
   * clip ends or is stopped (even before it starts). Rejects with a `ClipPlaybackError` when the clip
   * cannot be loaded or decoded, and with the browser's own error when it refuses to play, as for a
   * blocked autoplay.
   */
  play(url: string, options?: PlayOptions): Promise<void>;
  /**
   * Plays only the part of a clip between two media times, such as one word, as `PartPlayer` does. It
   * ends a clip that plays. `clipTime` stays `undefined`.
   */
  playPart(url: string, part: ClipPart): void;
  /** Stops the clip or the part that is playing, if any. */
  stop(): void;
  /**
   * Changes the speed of the clip that is playing, with the pitch kept and no gap in the sound. Does
   * nothing when no clip is playing: the next `play` sets its own speed.
   */
  setPlaybackRate(playbackRate: number): void;
  /**
   * Where the current clip is right now. `undefined` until its length is known, then a time until
   * `play` settles, `stop` is called or another clip replaces it. It fires no events: read it on
   * each animation frame while `play` is pending. The position is the browser's own: it can stick
   * just above 0 while the sound starts, and repeat a value for some frames.
   */
  clipTime(): ClipReading | undefined;
}

/** One reading of the clip that plays. */
export interface ClipReading extends ClipTime {
  /** Media seconds per second, as `playbackRate` or `setPlaybackRate` set it. */
  readonly speed: number;
}

export interface PlayOptions {
  /** Playback speed with the pitch kept, such as 0.75 for slow playback. Defaults to 1. */
  playbackRate?: number;
}

/** Thrown when an Audio Clip cannot be loaded or decoded, for example offline. */
export class ClipPlaybackError extends Error {
  readonly url: string;

  constructor(url: string, options?: ErrorOptions) {
    super(`The clip ${url} could not be played.`, options);
    this.name = "ClipPlaybackError";
    this.url = url;
  }
}

/**
 * The production player: one lazily created `HTMLAudioElement` shared by every clip, so starting
 * a clip always stops the one before it. A repeat of the clip that the element holds does not load
 * it again, because on a phone that takes up to a second.
 */
export function createHtmlAudioPlayer(
  createElement: () => HTMLAudioElement = () => new Audio(),
  parts: PartPlayer = createPartPlayer(),
): AudioPlayer {
  let element: HTMLAudioElement | undefined;
  let finishCurrent: (() => void) | undefined;
  let currentClip: AbortSignal | undefined;
  let heldUrl: string | undefined;
  // SHORTCUT: clips stay in memory until the app closes; drop old ones once a session loads 1,000.
  const loads = new Map<string, Promise<void>>();
  const inMemory = new Map<string, string>();

  async function keepInMemory(url: string): Promise<void> {
    try {
      const response = await fetch(url, { priority: "low" });
      if (response.ok) inMemory.set(url, URL.createObjectURL(await response.blob()));
    } catch {
      return;
    } finally {
      if (!inMemory.has(url)) loads.delete(url);
    }
  }

  return {
    load(url) {
      const loading = loads.get(url) ?? keepInMemory(url);
      loads.set(url, loading);
      return loading;
    },
    async play(url, { playbackRate = 1 } = {}) {
      element ??= createElement();
      const audio = element;
      parts.stop();
      audio.pause();
      finishCurrent?.();
      audio.defaultPlaybackRate = playbackRate;
      const hasSound = audio.error === null && audio.readyState >= audio.HAVE_CURRENT_DATA;
      if (heldUrl === url && hasSound) {
        audio.playbackRate = playbackRate;
        audio.currentTime = 0;
      } else {
        heldUrl = url;
        audio.src = inMemory.get(url) ?? url;
      }
      const listening = new AbortController();
      currentClip = listening.signal;
      const finished = new Promise<void>((resolve, reject) => {
        const { signal } = listening;
        finishCurrent = resolve;
        const finishWhenPaused = () => {
          if (audio.paused) resolve();
        };
        audio.addEventListener("ended", finishWhenPaused, { signal });
        audio.addEventListener("pause", finishWhenPaused, { signal });
        audio.addEventListener("error", () => reject(new ClipPlaybackError(url)), { signal });
      });
      try {
        await Promise.all([audio.play(), finished]);
      } catch (error) {
        const reason = error instanceof DOMException ? error.name : undefined;
        if (reason === "NotSupportedError") throw new ClipPlaybackError(url, { cause: error });
        if (reason !== "AbortError") throw error;
      } finally {
        listening.abort();
      }
    },
    playPart(url, part) {
      currentClip = undefined;
      element?.pause();
      parts.play(url, part);
    },
    stop() {
      parts.stop();
      currentClip = undefined;
      element?.pause();
    },
    setPlaybackRate(playbackRate) {
      if (element === undefined || currentClip?.aborted !== false) return;
      element.playbackRate = playbackRate;
    },
    clipTime() {
      if (element === undefined || currentClip?.aborted !== false) return undefined;
      const { currentTime: position, duration: length, playbackRate: speed } = element;
      return Number.isFinite(length) && length > 0 ? { position, length, speed } : undefined;
    },
  };
}
