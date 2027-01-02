import { eachFrame, type TalkClock } from "../daily-talk/talk-clock.ts";
import { bodyIn, type GeckoBody } from "./gecko-body.ts";
import { GeckoWalk, type Standing } from "./gecko-walk.ts";

/**
 * What a page leaves to him. `waits`: the Learner has something to do or to look at, so nothing of him begins. `heard`:
 * somebody is about to speak, and until then he may come in with his picture. `told`: there are only words to read.
 * `knocked`: somebody has knocked, and he goes to look.
 */
export type GeckoTurn = "waits" | "heard" | "told" | "knocked";

export type GeckoState = "stands" | "walks" | "caught" | "looks";

/** The gecko of one picture of his wall: when he walks, and when he stands still. */
export class GeckoOnWall {
  constructor(clock: TalkClock) {
    this.#clock = clock;
  }

  /** Finds him as soon as his drawing is in the page, and again after each change of it. Gives back how to leave. */
  enter(wall: Element, frame: Element, onState: (state: GeckoState) => void): () => void {
    this.#onState = onState;
    const look = () => this.#find(wall, frame);
    const watched = new MutationObserver(look);
    watched.observe(wall, { childList: true, subtree: true });
    look();
    this.#tell();
    return () => {
      watched.disconnect();
      this.#rest();
    };
  }

  /** Another page over the same picture. */
  turn(now: GeckoTurn): void {
    this.#turn = now;
    this.#plans = this.#isVoiceHeard ? [] : this.#plansOfPage();
    const isOver = now === "waits" || this.#walk.isCaught;
    if (isOver && !this.#isVoiceHeard) this.#walk.release();
    this.#wake();
  }

  /** He stands still from the first moment of a voice on, and a little after it he puts his foot down. */
  hear(isVoiceHeard: boolean): void {
    if (this.#isVoiceHeard === isVoiceHeard) return;
    this.#isVoiceHeard = isVoiceHeard;
    this.#plans = isVoiceHeard
      ? []
      : [{ in: 250, act: () => this.#walk.release() }, ...this.#plansOfPage()];
    if (isVoiceHeard) this.#walk.catch();
    this.#wake();
  }

  #find(wall: Element, frame: Element): void {
    const found = bodyIn(wall);
    if (found === undefined || found.figure === this.#body?.figure) return;
    const isFirst = this.#body === undefined;
    this.#body = found;
    if (isFirst && this.#mayCome() && isBeside(found.figure, frame)) {
      this.#walk = new GeckoWalk(start);
      this.#walk.walkTo(home);
    }
    found.draw(this.#walk.pose);
    this.#wake();
  }

  #plansOfPage(): readonly Plan[] {
    if (this.#turn === "knocked") {
      return [
        { in: 2450, act: () => this.#walk.lookAt([4, 2], 3) },
        { in: 2750, act: () => this.#goToLook() },
        { in: 3900, act: () => this.#walk.blink() },
      ];
    }
    if (this.#turn !== "told") return [];
    return [
      { in: 600, act: () => this.#walk.walkTo(this.#place) },
      { in: 750, act: () => this.#walk.lookAt([3.5, 3], 5) },
      { in: 1800, act: () => this.#walk.blink() },
      { in: 1890, act: () => this.#walk.lookAt([0, 0], 0) },
    ];
  }

  #goToLook(): void {
    this.#place = nearDoor;
    this.#walk.walkTo(nearDoor);
  }

  #mayCome(): boolean {
    return this.#turn !== "waits" && !this.#isVoiceHeard && !this.#clock.reduced();
  }

  #wake(): void {
    if (this.#stop !== undefined || this.#body === undefined || this.#clock.reduced()) return;
    if (!this.#isBusy()) return;
    let last = this.#clock.now();
    this.#stop = eachFrame(this.#clock, () => {
      const now = this.#clock.now();
      this.#pass(Math.min(longestFrame, now - last));
      last = now;
    });
    this.#tell();
  }

  #pass(ms: number): void {
    const due = this.#plans.filter((plan) => plan.in <= ms);
    this.#plans = this.#plans.flatMap((plan) =>
      plan.in <= ms ? [] : [{ ...plan, in: plan.in - ms }],
    );
    for (const { act } of due) act();
    const isDrawn = this.#walk.isMoving;
    this.#walk.pass(ms);
    if (isDrawn) this.#body?.draw(this.#walk.pose);
    if (!this.#isBusy()) this.#rest();
    this.#tell();
  }

  #isBusy(): boolean {
    return this.#plans.length > 0 || this.#walk.isMoving;
  }

  #rest(): void {
    this.#stop?.();
    this.#stop = undefined;
  }

  #tell(): void {
    const { isCaught, isWalking, isMoving } = this.#walk;
    this.#onState?.(isCaught ? "caught" : isWalking ? "walks" : isMoving ? "looks" : "stands");
  }

  #walk = new GeckoWalk(home);
  /** Where he belongs in this picture. */
  #place = home;
  #turn: GeckoTurn = "waits";
  #plans: readonly Plan[] = [];
  #isVoiceHeard = false;
  #body: GeckoBody | undefined;
  #onState: ((state: GeckoState) => void) | undefined;
  #stop: (() => void) | undefined;
  readonly #clock: TalkClock;
}

interface Plan {
  /** In ms of his own time, which stands still while the page is in the background. */
  readonly in: number;
  readonly act: () => void;
}

const longestFrame = 50;

/** Where he stands in the drawing. */
export const home: Standing = { x: 106, y: 104, angle: -12, size: 0.36 };

/** Two steps nearer to the door, and well away from whatever hangs there. */
const nearDoor: Standing = { ...home, x: 118, y: 101.45 };

/** Four strides before it, half outside of the picture. */
const start: Standing = { ...home, x: 44.02, y: 117.17 };

/** His picture has only just begun to come in, so nobody has seen him in it. A laptop cuts its left edge off. */
function isBeside(figure: Element, frame: Element): boolean {
  const picture = figure.closest('[data-slot="place-shot"]') ?? figure;
  const { right, width } = frame.getBoundingClientRect();
  const left = Math.max(figure.getBoundingClientRect().left, picture.getBoundingClientRect().left);
  return left >= right - width * 0.03;
}
