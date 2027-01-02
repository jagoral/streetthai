import { armsDown, calm } from "../acts/cat/cat-pose.ts";
import { step, type Cue } from "../acts/cat/springs.ts";
import { place, see, type ActOnShelf } from "./shelf-stage.ts";

/** The cat looks at the egg, then at you, and at the egg again. Nothing happens. */
export class WaitsForEgg implements ActOnShelf {
  cues(): readonly Cue[] {
    return [
      {
        at: 0,
        to: { ...calm, ...armsDown, lean: -4, hipY: 1, squash: 0.96 },
        quick: 34,
        swing: 0.8,
        look: { eyes: "open" },
      },
      {
        at: 90,
        to: {
          lean: 23,
          hipX: 5,
          squash: 1.04,
          yaw: 1,
          pitch: 0.45,
          tilt: 9,
          headX: 4,
          headY: 1,
          ears: -5,
        },
        quick: 24,
        swing: 0.68,
      },
      { at: 110, to: { leftX: -19, leftY: -17 }, quick: 20 },
      {
        at: 560,
        to: {
          lean: 3,
          hipX: 1,
          yaw: -0.12,
          pitch: -0.1,
          tilt: -9,
          headX: -1,
          headY: 0,
          squash: 1,
          ears: 3,
        },
        quick: 26,
        swing: 0.62,
      },
      { at: 580, to: armsDown, quick: 20 },
      { at: 850, look: { eyes: "shut" } },
      { at: 950, look: { eyes: "open" } },
      {
        at: 1070,
        to: {
          lean: 19,
          hipX: 4,
          yaw: 1,
          pitch: 0.5,
          tilt: 11,
          headX: 4,
          headY: 1,
          ears: -3,
          tail: 10,
        },
        quick: 22,
        swing: 0.66,
      },
      { at: 1090, to: { leftX: -18, leftY: -16.5 }, quick: 20 },
    ];
  }

  begin(): void {}
  end(): void {}
  advance(): void {}
  readonly isStill = true;

  drawInto(): void {}
}

/** The cat looks away for a moment. The egg shakes behind its back, and somebody looks at it out of the shell. */
export class MissesEgg implements ActOnShelf {
  cues(): readonly Cue[] {
    const shakes = (speed: number) => () => {
      this.#turning += speed;
    };
    return [
      {
        at: 0,
        to: { ...calm, ...armsDown, yaw: 0.5, pitch: 0.2 },
        quick: 34,
        swing: 0.8,
        look: { eyes: "open" },
      },
      {
        at: 90,
        to: { yaw: -1, pitch: -0.5, tilt: -9, lean: -6, headX: -2, tail: 12 },
        quick: 24,
        swing: 0.68,
      },
      { at: 330, does: shakes(190) },
      { at: 500, does: shakes(-260) },
      { at: 660, does: shakes(60) },
      { at: 690, to: { ears: -12 }, quick: 40, swing: 0.5 },
      {
        at: 800,
        to: {
          yaw: 1,
          pitch: 0.1,
          tilt: 4,
          lean: -12,
          hipX: -2,
          headX: -2,
          headY: -3,
          wide: 1.32,
          squash: 1.1,
          puff: 1.4,
          curl: -10,
          tail: -10,
        },
        quick: 36,
        swing: 0.5,
        kick: { rootY: -170 },
      },
      {
        at: 815,
        to: { rightX: 23, rightY: -39, leftX: -22, leftY: -38 },
        quick: 30,
        swing: 0.65,
      },
      {
        at: 1170,
        to: {
          lean: 17,
          hipX: 4,
          yaw: 1,
          pitch: 0.4,
          tilt: 8,
          headX: 3,
          headY: 0,
          wide: 1.14,
          squash: 1,
          puff: 1,
          curl: 0,
          tail: 12,
          ears: -4,
        },
        quick: 17,
        swing: 0.66,
      },
      { at: 1190, to: { ...armsDown, leftX: -18, leftY: -16.5 }, quick: 18 },
    ];
  }

  begin(): void {
    this.#sinceOpen = -opensAfter;
  }

  end(): void {
    this.#sinceOpen = longAgo;
    this.#turned = this.#turning = this.#risingAt = 0;
    this.#risen = risesTo;
  }

  advance(): void {
    this.#turning += (-this.#turned * 620 - this.#turning * 9) * step;
    this.#turned += this.#turning * step;
    if (this.#sinceOpen === undefined) return;
    this.#sinceOpen += step;
    if (this.#sinceOpen < 0.03) return;
    this.#risingAt += ((risesTo - this.#risen) * 340 - this.#risingAt * 24) * step;
    this.#risen += this.#risingAt * step;
  }

  get isStill(): boolean {
    if (this.#sinceOpen === undefined) return true;
    return this.#sinceOpen > 1.5 && Math.abs(this.#turning) < 0.5;
  }

  drawInto(drawing: SVGSVGElement): void {
    const since = this.#sinceOpen ?? -1;
    const isOpen = since >= 0;
    see(drawing, "whole", !isOpen);
    for (const part of ["half", "cap", "young"]) see(drawing, part, isOpen);
    const shell = `translate(182 94) rotate(${this.#turned.toFixed(2)})`;
    place(drawing, "whole", shell);
    place(drawing, "half", shell);
    if (!isOpen) return;
    place(drawing, "cap", capAt(since));
    const size = Math.max(0.5, Math.min(1.04, 0.55 - this.#risen * 0.021));
    place(
      drawing,
      "young",
      `translate(181 ${(94 + this.#risen).toFixed(2)}) scale(${size.toFixed(3)})`,
    );
  }

  /** In seconds, and below 0 before it opens. */
  #sinceOpen: number | undefined;
  #turned = 0;
  #turning = 0;
  #risen = -1;
  #risingAt = 0;
}

/** The upper half of the shell flies over the other one, hops once and rocks until it lies. */
function capAt(since: number): string {
  const share = Math.min(1, since / capFlies);
  const hop = Math.min(1, Math.max(0, since - capFlies) / 0.16);
  const x = 182 + 54 * (1 - (1 - share) ** 1.3);
  const arc = -104 * share * (1 - share) - 16 * hop * (1 - hop);
  const y = 94 + arc - 41.5 + 27.5 * share * share;
  const rocks =
    share < 1 ? 0 : 14 * Math.sin(since * 15) * Math.exp(-Math.max(0, since - capFlies) * 7);
  return `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(192 * share + rocks).toFixed(1)})`;
}

const opensAfter = 0.66;
const capFlies = 0.46;
const risesTo = -21;
const longAgo = 9;
