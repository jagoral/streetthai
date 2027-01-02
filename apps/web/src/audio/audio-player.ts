import type { ClipTime } from "@streetthai/content";
import { createClipLine } from "./clip-line.ts";
import { networkClips, type KeptClips } from "./kept-clips.ts";
import { quietPartOf, silenced } from "./quiet-part.ts";
import { createPartPlayer, type ClipPart, type PartPlayer } from "./part-player.ts";

/** What a player needs of the clips on the device. */
export type PlayedClips = Pick<KeptClips, "load" | "find" | "forget">;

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
   * Stops any clip that is playing, then plays the clip at `url` from its start. Resolves with how it was
   * over: it ended, or it was stopped (even before it starts). Rejects with a `ClipPlaybackError` when the clip
   * cannot be loaded or decoded, and with the browser's own error when it refuses to play, as for a
   * blocked autoplay. A pause that this player did not ask for, as when headphones are unplugged or a call
   * comes in, rejects with a `NotAllowedError` too.
   */
  play(url: string, options?: PlayOptions): Promise<ClipEnd>;
  /**
   * Starts the clip at `url` without sound, for a `play` of the same clip a moment later, which then turns
   * the sound on from the beginning. Call it in the tap: phones let sound start only there. It stops what
   * plays and reports nothing, not even a clip that cannot load. Anything else the player is asked to do
   * ends it. A browser that pauses the clip as the sound comes on has refused it: that `play` rejects with
   * a `NotAllowedError`.
   */
  prepare(url: string, options?: PlayOptions): void;
  /**
   * Plays only the part of a clip between two media times, such as one word, as `PartPlayer` does. It
   * ends a clip that plays. `clipTime` stays `undefined`.
   */
  playPart(url: string, part: ClipPart): void;
  /** Stops the clip or the part that is playing, if any. */
  stop(): void;
  /**
   * Keeps the clip that is playing where it is, in silence, until `goOn`. Its `play` stays pending, and
   * its `clipTime` has the speed 0. `stop` and another clip end it as always. Does nothing when no clip is
   * playing.
   */
  hold(): void;
  /** Lets a clip that `hold` keeps sound on from the same place. */
  goOn(): void;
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

/** `ended` only when the clip sounded to its end. `stop`, another clip and a part of one make it `stopped`. */
export type ClipEnd = "ended" | "stopped";

/** One reading of the clip that plays. */
export interface ClipReading extends ClipTime {
  /** Media seconds per second, as `playbackRate` or `setPlaybackRate` set it, and 0 while `hold` keeps it. */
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
 * it again, because on a phone that takes up to a second. A clip that the network does not bring plays from
 * the device when `clips` has it there, and one from the device that does not play comes from the network.
 */
export function createHtmlAudioPlayer(
  createElement: () => HTMLAudioElement = () => new Audio(),
  parts: PartPlayer = createPartPlayer(),
  clips: PlayedClips = networkClips,
): AudioPlayer {
  let element: HTMLAudioElement | undefined;
  let finishCurrent: (() => void) | undefined;
  let refuseCurrent: ((error: Error) => void) | undefined;
  let currentClip: AbortSignal | undefined;
  let heldUrl: string | undefined;
  let isWaiting = false;
  /** The clip that a tap waits for in silence, and the speed it will have. */
  let awaited: AwaitedClip | undefined;
  const inMemory = new Map<string, string>();

  /** The clip as it may sound. One from the device that cannot be decoded is forgotten, and the network asked. */
  async function fetchForMemory(url: string, priority: RequestPriority): Promise<Blob> {
    const bring = () => clips.load(url, { priority });
    const quiet = quietPartOf(url);
    const clip = await bring();
    if (quiet === undefined) return clip;
    try {
      return await silenced(await clip.arrayBuffer(), quiet);
    } catch {
      void clips.forget(url);
      return silenced(await (await bring()).arrayBuffer(), quiet);
    }
  }

  const line = createClipLine(async (url, priority) => {
    try {
      inMemory.set(url, URL.createObjectURL(await fetchForMemory(url, priority)));
      return true;
    } catch {
      return false;
    }
  });

  let prepared: PreparedClip | undefined;

  function open(url: string, playbackRate: number): HTMLAudioElement {
    element ??= createElement();
    isWaiting = false;
    awaited = undefined;
    parts.stop();
    element.pause();
    finishCurrent?.();
    element.muted = false;
    element.loop = false;
    element.defaultPlaybackRate = playbackRate;
    const hasSound = element.error === null && element.readyState >= element.HAVE_CURRENT_DATA;
    if (heldUrl === url && hasSound) {
      element.playbackRate = playbackRate;
      element.currentTime = 0;
    } else {
      heldUrl = url;
      element.src = inMemory.get(url) ?? url;
    }
    return element;
  }

  /** Plays what `audio` holds until it ends or is stopped. */
  async function sound(
    url: string,
    audio: HTMLAudioElement,
    playbackRate: number,
    waiting?: PreparedClip,
  ): Promise<ClipEnd> {
    const listening = new AbortController();
    const { signal } = listening;
    currentClip = signal;
    const finished = new Promise<ClipEnd>((resolve, reject) => {
      finishCurrent = () => resolve("stopped");
      refuseCurrent = reject;
      const end = () => {
        if (audio.ended && !audio.muted) resolve("ended");
      };
      audio.addEventListener("ended", end, { signal });
      const pause = () => {
        if (!audio.paused || isWaiting) return;
        if (audio.ended) resolve("ended");
        else reject(new DOMException("The browser paused the clip.", "NotAllowedError"));
      };
      audio.addEventListener("pause", pause, { signal });
      audio.addEventListener("error", () => reject(new ClipPlaybackError(url)), { signal });
    });
    if (waiting !== undefined) {
      audio.playbackRate = playbackRate;
      soundFromStart(audio, signal);
    }
    try {
      const [, end] = await Promise.all([waiting?.started ?? audio.play(), finished]);
      return end;
    } catch (error) {
      const reason = error instanceof DOMException ? error.name : undefined;
      if (reason === "NotSupportedError") throw new ClipPlaybackError(url, { cause: error });
      if (reason !== "AbortError") throw error;
      return "stopped";
    } finally {
      listening.abort();
    }
  }

  /**
   * After a clip did not play: from the device instead of the network, or the other way round. A clip with a
   * silent part is made again, because its own address would sound whole.
   */
  async function changeSource(url: string, audio: HTMLAudioElement): Promise<boolean> {
    heldUrl = undefined;
    const old = inMemory.get(url);
    if (old !== undefined && audio.src === old) {
      URL.revokeObjectURL(old);
      inMemory.delete(url);
      line.forget(url);
      void clips.forget(url);
      if (quietPartOf(url) !== undefined) await line.loadTapped(url);
      return quietPartOf(url) === undefined || inMemory.has(url);
    }
    if (quietPartOf(url) !== undefined) return false;
    const kept = old === undefined ? await clips.find(url) : undefined;
    if (kept !== undefined) inMemory.set(url, URL.createObjectURL(kept));
    return inMemory.has(url);
  }

  function stop(): void {
    parts.stop();
    prepared = undefined;
    awaited = undefined;
    currentClip = undefined;
    isWaiting = false;
    finishCurrent?.();
    element?.pause();
  }

  /**
   * Starts the element in the tap, without a sound, and puts the clip before all others. A phone lets an element
   * that a tap has started sound later too, when the clip is there.
   */
  function awaitClip(url: string, playbackRate: number): AwaitedClip {
    if (awaited?.url === url) return awaited;
    stop();
    element ??= createElement();
    heldUrl = undefined;
    element.muted = true;
    element.loop = true;
    element.src = silence;
    element.play().catch(() => {});
    awaited = { url, playbackRate, isThere: loadTapped(url) };
    return awaited;
  }

  /**
   * Asks once more for a clip with a silent part when a request from before the tap has failed. Any other clip
   * then plays from its own address.
   */
  async function loadTapped(url: string): Promise<void> {
    const takesOver = line.isLoading(url);
    await line.loadTapped(url);
    if (takesOver && waitsForSilence(url)) await line.loadTapped(url);
  }

  /** Whether only the clip in memory is silent where it must be, and it is not there yet. */
  const waitsForSilence = (url: string) => quietPartOf(url) !== undefined && !inMemory.has(url);

  return {
    load: line.load,
    async play(url, { playbackRate = 1 } = {}) {
      if (line.isLoading(url) || waitsForSilence(url)) {
        const clip = awaitClip(url, playbackRate);
        finishCurrent?.();
        const left = new Promise<"stopped">((resolve) => {
          finishCurrent = () => resolve("stopped");
        });
        if ((await Promise.race([left, clip.isThere])) === "stopped") return "stopped";
        if (waitsForSilence(url)) throw new ClipPlaybackError(url);
        ({ playbackRate } = clip);
      }
      const waiting = prepared?.url === url && isRunning(prepared.audio) ? prepared : undefined;
      prepared = undefined;
      const audio = waiting?.audio ?? open(url, playbackRate);
      const playing = sound(url, audio, playbackRate, waiting);
      const clip = currentClip;
      try {
        return await playing;
      } catch (error) {
        if (!(error instanceof ClipPlaybackError) || currentClip !== clip) throw error;
        const hasOther = await changeSource(url, audio);
        if (currentClip !== clip) return "stopped";
        if (!hasOther) throw error;
        return sound(url, open(url, playbackRate), playbackRate);
      }
    },
    prepare(url, { playbackRate = 1 } = {}) {
      if (line.isLoading(url) || waitsForSilence(url)) {
        awaitClip(url, playbackRate);
        return;
      }
      const audio = open(url, playbackRate);
      currentClip = undefined;
      finishCurrent = undefined;
      audio.muted = true;
      audio.loop = true;
      const started = audio.play();
      started.catch(() => {});
      prepared = { url, audio, started };
    },
    playPart(url, part) {
      prepared = undefined;
      awaited = undefined;
      currentClip = undefined;
      finishCurrent?.();
      element?.pause();
      parts.play(url, part);
    },
    stop,
    hold() {
      if (element === undefined || element.ended || currentClip?.aborted !== false) return;
      isWaiting = true;
      element.pause();
    },
    goOn() {
      if (!isWaiting || element === undefined || currentClip?.aborted !== false) return;
      isWaiting = false;
      const clip = currentClip;
      element.play().catch((error) => {
        if (currentClip === clip) refuseCurrent?.(error);
      });
    },
    setPlaybackRate(playbackRate) {
      if (awaited !== undefined) awaited.playbackRate = playbackRate;
      if (element === undefined || currentClip?.aborted !== false) return;
      element.playbackRate = playbackRate;
    },
    clipTime() {
      if (element === undefined || element.muted || currentClip?.aborted !== false)
        return undefined;
      const { currentTime: position, duration: length, playbackRate } = element;
      const speed = isWaiting ? 0 : playbackRate;
      return Number.isFinite(length) && length > 0 ? { position, length, speed } : undefined;
    },
  };
}

interface AwaitedClip {
  readonly url: string;
  playbackRate: number;
  /** Resolves when the clip is there or has failed. */
  readonly isThere: Promise<void>;
}

/** A sound of a few samples, all of them silent. */
export const silence =
  "data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA";

interface PreparedClip {
  readonly url: string;
  readonly audio: HTMLAudioElement;
  /** Settles as the browser answers the silent start. */
  readonly started: Promise<void>;
}

function isRunning({ paused, error }: HTMLAudioElement): boolean {
  return !paused && error === null;
}

/** A seek takes a moment, and until it ends the clip could still sound from the middle. */
function soundFromStart(audio: HTMLAudioElement, signal: AbortSignal): void {
  audio.addEventListener("seeked", () => (audio.muted = false), { once: true, signal });
  audio.currentTime = 0;
  audio.loop = false;
  if (!audio.seeking) audio.muted = false;
}
