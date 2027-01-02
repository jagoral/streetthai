import type { ClipTime } from "@streetthai/content";
import type { AudioPlayer, ClipEnd, ClipReading, PlayOptions } from "../src/audio/audio-player.ts";
import type { ClipPart } from "../src/audio/part-player.ts";

/**
 * An in-memory AudioPlayer: records every clip URL it was asked to load or play and every stop, and keeps
 * the current clip playing until `finish()`, `stop()` or `fail()` ends it. No time passes: the clip
 * time is `undefined` until the test sets it with `setClipTime()`, and again once the clip is over.
 * `prepared` holds the clips that were started without sound, and `silent` the one that still runs so.
 * `speed` is the speed the current or last clip was asked to play at. `part` is the part that sounds.
 */
export class FakeAudioPlayer implements AudioPlayer {
  readonly loaded: string[] = [];
  readonly started: string[] = [];
  readonly parts: ClipPart[] = [];
  readonly prepared: string[] = [];
  silent: string | undefined;
  part: ClipPart | undefined;
  stops = 0;
  speed = 1;
  isHeld = false;
  /** What every `load` waits for, as on a slow line. */
  line: Promise<void> = Promise.resolve();

  load(url: string): Promise<void> {
    this.loaded.push(url);
    return this.line;
  }

  /** Settles a few steps after the clip is over, as the real player does, and not at once. */
  async play(url: string, { playbackRate = 1 }: PlayOptions = {}): Promise<ClipEnd> {
    this.#end();
    this.speed = playbackRate;
    this.started.push(url);
    const finished = new Promise<ClipEnd>((resolve, reject) => {
      this.#resolveCurrent = resolve;
      this.#rejectCurrent = reject;
    });
    const [, end] = await Promise.all([Promise.resolve(), finished]);
    return end;
  }

  prepare(url: string, { playbackRate = 1 }: PlayOptions = {}): void {
    this.#end();
    this.speed = playbackRate;
    this.prepared.push(url);
    this.silent = url;
  }

  playPart(_url: string, part: ClipPart): void {
    this.#end();
    this.parts.push(part);
    this.part = part;
  }

  stop(): void {
    this.stops += 1;
    this.#end();
  }

  hold(): void {
    if (this.#resolveCurrent !== undefined) this.isHeld = true;
  }

  goOn(): void {
    this.isHeld = false;
  }

  setPlaybackRate(playbackRate: number): void {
    if (this.#resolveCurrent !== undefined) this.speed = playbackRate;
  }

  clipTime(): ClipReading | undefined {
    return this.#clipTime && { ...this.#clipTime, speed: this.isHeld ? 0 : this.speed };
  }

  setClipTime(time: ClipTime): void {
    if (this.#resolveCurrent === undefined) throw new Error("no clip is playing");
    this.#clipTime = time;
  }

  finish(): void {
    this.#end("ended");
  }

  fail(error: Error): void {
    this.#rejectCurrent?.(error);
    this.#clear();
  }

  #clipTime: ClipTime | undefined;
  #resolveCurrent: ((end: ClipEnd) => void) | undefined;
  #rejectCurrent: ((error: Error) => void) | undefined;

  #end(end: ClipEnd = "stopped"): void {
    this.silent = undefined;
    this.#resolveCurrent?.(end);
    this.#clear();
  }

  #clear(): void {
    this.part = undefined;
    this.isHeld = false;
    this.#resolveCurrent = undefined;
    this.#rejectCurrent = undefined;
    this.#clipTime = undefined;
  }
}
