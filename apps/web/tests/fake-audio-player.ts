import type { AudioPlayer } from "../src/audio/audio-player.ts";

/**
 * An in-memory AudioPlayer: records every clip URL it was asked to play and every stop, and keeps
 * the current clip playing until `finish()` or `stop()` ends it.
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

  finish(): void {
    this.#end();
  }

  fail(error: Error): void {
    this.#rejectCurrent?.(error);
    this.#resolveCurrent = undefined;
    this.#rejectCurrent = undefined;
  }

  #resolveCurrent: (() => void) | undefined;
  #rejectCurrent: ((error: Error) => void) | undefined;

  #end(): void {
    this.#resolveCurrent?.();
    this.#resolveCurrent = undefined;
    this.#rejectCurrent = undefined;
  }
}
