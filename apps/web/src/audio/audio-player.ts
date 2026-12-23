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
  /** Stops the clip that is playing, if any. */
  stop(): void;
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
  return {
    async play(url, { playbackRate = 1 } = {}) {
      element ??= createElement();
      const audio = element;
      audio.pause();
      finishCurrent?.();
      audio.defaultPlaybackRate = playbackRate;
      audio.src = url;
      const listening = new AbortController();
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
    stop() {
      element?.pause();
    },
  };
}
