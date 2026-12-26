import type { AudioPlayer } from "./audio-player.ts";

/** Knows when the first clip of a visit is there, so that code which can wait does not take its line. */
export interface FirstClip {
  /** The same `load`, whose first call names the first clip. */
  watch(load: AudioPlayer["load"]): AudioPlayer["load"];
  /**
   * Resolves once the first clip is there or has failed. Never waits long: not for a page that asks for no
   * clip, and not for a clip that does not come.
   */
  isThere(this: void): Promise<void>;
}

export interface FirstClipOptions {
  readonly sleep: (ms: number) => Promise<void>;
  /** How long a page may take to ask for its first clip. */
  readonly askWithin: number;
  /** How long that clip may take to come. */
  readonly comeWithin: number;
}

export function createFirstClip({ sleep, askWithin, comeWithin }: FirstClipOptions): FirstClip {
  let loading: Promise<void> | undefined;
  const { promise: asked, resolve: tellAsked } = Promise.withResolvers<void>();
  return {
    watch: (load) => (url) => {
      const clip = load(url);
      loading ??= clip;
      tellAsked();
      return clip;
    },
    async isThere() {
      await Promise.race([asked, sleep(askWithin)]);
      if (loading !== undefined) await Promise.race([loading, sleep(comeWithin)]);
    },
  };
}
