import type { ClipTime } from "@streetthai/content";

/**
 * Plays one Audio Clip at a time. Injected from the composition root (`router.tsx`) through the
 * router context key `audio`, so tests pass a fake instead of touching real media.
 */
export interface AudioPlayer {
  /**
   * Stops any clip that is playing, then plays the clip at `url`. Resolves when the clip ends or
   * is stopped (even before it starts). Rejects with a `ClipPlaybackError` when the clip cannot be
   * loaded or decoded, and with the browser's own error when it refuses to play, as for a blocked
   * autoplay.
   */
  play(url: string, options?: PlayOptions): Promise<void>;
  /**
   * Plays only the part of a clip between two media times, such as one word, instead of whatever
   * plays now. It is an extra: when the sound cannot load or the browser refuses it, nothing happens.
   * `clipTime` stays `undefined`.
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

/** Two media times of a clip, in seconds. */
export interface ClipPart {
  readonly from: number;
  readonly to: number;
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
 * a clip always stops the one before it.
 */
export function createHtmlAudioPlayer(
  createElement: () => HTMLAudioElement = () => new Audio(),
): AudioPlayer {
  let element: HTMLAudioElement | undefined;
  let finishCurrent: (() => void) | undefined;
  let currentClip: AbortSignal | undefined;
  let partUrl: string | undefined;
  let endPart: (() => void) | undefined;
  return {
    async play(url, { playbackRate = 1 } = {}) {
      element ??= createElement();
      const audio = element;
      endPart?.();
      partUrl = undefined;
      audio.pause();
      finishCurrent?.();
      audio.defaultPlaybackRate = playbackRate;
      audio.src = url;
      const listening = new AbortController();
      currentClip = listening.signal;
      const finished = new Promise<void>((resolve, reject) => {
        const { signal } = listening;
        finishCurrent = resolve;
        audio.addEventListener("ended", () => resolve(), { signal });
        audio.addEventListener("pause", () => resolve(), { signal });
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
    playPart(url, { from, to }) {
      element ??= createElement();
      const audio = element;
      endPart?.();
      if (partUrl !== url) {
        audio.pause();
        currentClip = undefined;
        audio.defaultPlaybackRate = 1;
        audio.src = url;
        partUrl = url;
      }
      audio.currentTime = from;
      const watch = setInterval(() => {
        if (audio.currentTime < to) return;
        audio.pause();
        end();
      }, partCheckEvery);
      const end = () => {
        clearInterval(watch);
        if (endPart === end) endPart = undefined;
      };
      endPart = end;
      audio.play().catch(end);
    },
    stop() {
      endPart?.();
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

/** How often, in ms, a part looks whether it is over. The media element's own events come too late. */
const partCheckEvery = 10;
