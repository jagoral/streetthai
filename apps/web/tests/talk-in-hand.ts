import { flushSync } from "react-dom";
import { expect } from "vitest";
import { ClipPlaybackError, type ClipEnd, type PlayOptions } from "../src/audio/audio-player.ts";
import { iSaidIt } from "../src/features/daily-talk/said-button.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";

/** Says each clip in no time, or answers as a phone does on which no clip loads. */
export class QuickVoices extends FakeAudioPlayer {
  /** `never` loads no clip, and `by hand` waits for `finish()`. */
  clips: "at once" | "never" | "by hand" = "at once";

  override async play(url: string, options?: PlayOptions): Promise<ClipEnd> {
    const playing = super.play(url, options);
    if (this.clips === "never") this.fail(new ClipPlaybackError(url));
    if (this.clips === "at once") this.finish();
    return playing;
  }
}

/** Screens of a talk in a test, whose voices take no time and whose clock moves by hand. */
export abstract class TalkInHand {
  readonly audio = new QuickVoices();
  readonly clock: FakeRideMotion;
  readonly container = document.createElement("div");

  constructor(hasMotion = false) {
    this.clock = new FakeRideMotion(!hasMotion);
  }

  /** What changes with each screen, even if its words stay. */
  protected abstract step(): unknown;

  /** Renders the same page again, so that React does what it has put off. */
  protected abstract render(): void;

  /** The words of the screen, without those that only a screen reader has. */
  words(): string {
    return this.container.querySelector("main")?.innerText.replaceAll(/\s+/g, " ") ?? "";
  }

  buttons(): readonly HTMLButtonElement[] {
    return [...this.container.querySelectorAll<HTMLButtonElement>("main button")].filter(
      (one) => one.closest("[inert]") === null && one.checkVisibility({ visibilityProperty: true }),
    );
  }

  button(name: string | RegExp): HTMLButtonElement | undefined {
    return this.buttons().find((one) =>
      typeof name === "string" ? nameOf(one) === name : name.test(nameOf(one)),
    );
  }

  async press(name: string | RegExp): Promise<void> {
    await this.until(() => this.button(name) !== undefined);
    this.button(name)?.click();
    await this.settle();
  }

  /** Says the line for a time in ms, and then taps that it was said. */
  async speak(ms = 4000): Promise<void> {
    await this.until(() => this.button(iSaidIt) !== undefined);
    this.letPass(ms);
    await this.press(iSaidIt);
  }

  /** The same while the voices wait, so nothing settles after the tap. */
  async sayAndTap(ms = 2000): Promise<void> {
    await this.until(() => this.button(iSaidIt) !== undefined);
    this.letPass(ms);
    this.button(iSaidIt)?.click();
  }

  /**
   * Lets time pass, with a frame each 50 ms. React starts to count a moment after the page shows what it counts, so it
   * catches up before the first frame and after each one. Throws when nothing counts.
   */
  pass(ms: number): void {
    this.catchUp();
    if (!this.clock.running) throw new Error("nothing counts the time that should pass");
    this.letPass(ms);
  }

  /** The same while nobody knows whether anything counts. */
  letPass(ms: number): void {
    this.catchUp();
    for (let left = ms; left > 0; left -= 50) {
      this.clock.advance(Math.min(50, left));
      this.catchUp();
    }
  }

  private catchUp(): void {
    flushSync(() => this.render());
  }

  /** Lets every voice end and every wait of the page be over. */
  async settle(): Promise<void> {
    let before: string | undefined;
    for (let same = 0; same < 2;) {
      await turnOfTheBrowser();
      this.letPass(400);
      const now = `${this.audio.started.length} ${this.container.innerHTML.length} ${this.step()}`;
      same = now === before ? same + 1 : 0;
      before = now;
    }
  }

  async until(isSo: () => boolean): Promise<void> {
    await expectSoon(() => {
      this.letPass(50);
      return isSo();
    });
  }
}

async function expectSoon(isSo: () => boolean): Promise<void> {
  await expect.poll(isSo, { interval: 1 }).toBe(true);
}

export function nameOf(button: HTMLElement): string {
  return (button.ariaLabel ?? button.innerText).replaceAll(/\s+/g, " ").trim();
}

function turnOfTheBrowser(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.addEventListener("message", () => resolve(), { once: true });
    port1.start();
    port2.postMessage(undefined);
  });
}
