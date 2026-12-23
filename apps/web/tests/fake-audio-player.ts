import type { ClipTime } from "@streetthai/content";
import type { AudioPlayer, ClipReading } from "../src/audio/audio-player.ts";

/**
 * An in-memory AudioPlayer: records every clip URL it was asked to play and every stop, and keeps
 * the current clip playing until `finish()`, `stop()` or `fail()` ends it. No time passes: the clip
 * time is `undefined` until the test sets it with `setClipTime()`, and again once the clip is over.
 */
export class FakeAudioPlayer implements AudioPlayer {
  readonly started: string[] = [];
  stops = 0;

  play(url: string): Promise<void> {
    this.#end();
    this.started.push(url);
    return new Promise((resolve, reject) => {
      this.#resolveCurrent = resolve;
      this.#rejectCurrent = reject;
    });
  }

  stop(): void {
    this.stops += 1;
    this.#end();
  }

  clipTime(): ClipReading | undefined {
    return this.#clipTime;
  }

  setClipTime(time: ClipTime): void {
    if (this.#resolveCurrent === undefined) throw new Error("no clip is playing");
    this.#clipTime = { speed: 1, ...time };
  }

  finish(): void {
    this.#end();
  }

  fail(error: Error): void {
    this.#rejectCurrent?.(error);
    this.#clear();
  }

  #clipTime: ClipReading | undefined;
  #resolveCurrent: (() => void) | undefined;
  #rejectCurrent: ((error: Error) => void) | undefined;

  #end(): void {
    this.#resolveCurrent?.();
    this.#clear();
  }

  #clear(): void {
    this.#resolveCurrent = undefined;
    this.#rejectCurrent = undefined;
    this.#clipTime = undefined;
  }
}
