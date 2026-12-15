/**
 * Plays one Audio Clip at a time. Injected from the composition root (`router.tsx`) through the
 * router context key `audio`, so tests pass a fake instead of touching real media.
 */
export interface AudioPlayer {
  /**
   * Stops any clip that is playing, then plays the clip at `url`. Resolves when the clip ends or
   * is stopped (even before it starts), and rejects when the browser refuses to play it.
   */
  play(url: string): Promise<void>;
  /** Stops the clip that is playing, if any. */
  stop(): void;
}

/**
 * The production player: one lazily created `HTMLAudioElement` shared by every clip, so starting
 * a clip always stops the one before it.
 */
export function createHtmlAudioPlayer(
  createElement: () => HTMLAudioElement = () => new Audio(),
): AudioPlayer {
  let element: HTMLAudioElement | undefined;
  return {
    async play(url) {
      element ??= createElement();
      const audio = element;
      audio.pause();
      audio.src = url;
      const listening = new AbortController();
      const finished = new Promise<void>((resolve) => {
        for (const event of ["ended", "pause", "error"]) {
          audio.addEventListener(event, () => resolve(), { signal: listening.signal });
        }
      });
      try {
        await audio.play();
        await finished;
      } catch (error) {
        if (!isStoppedBeforeStart(error)) throw error;
      } finally {
        listening.abort();
      }
    },
    stop() {
      element?.pause();
    },
  };
}

function isStoppedBeforeStart(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
