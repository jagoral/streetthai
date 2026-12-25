import type { ScreenWay } from "./sounds-run.ts";

/** How the words of one screen look on this frame. */
export interface PanelLook {
  /** How far they are beside their place, in px. */
  readonly x: number;
  /** How visible they are, from 0 to 1. */
  readonly strength: number;
}

/** The screens of the intro in motion. Every method may be called at any moment, and the latest wins. */
export interface ScreenGlide {
  readonly isStill: boolean;
  /** Goes to a screen from the places and the strength that things have. */
  go(screen: number, way: ScreenWay): void;
  /** A finger is `by` px from where it took the words, at `time` in ms. */
  drag(by: number, time: number): void;
  /** The finger let go, and the words go back to their place, with its speed unless it was at rest. */
  letGo(isAtRest: boolean): void;
  advance(ms: number): void;
  look(screen: number): PanelLook;
}

/**
 * The change between the screens without the page: the old words fade within 90 ms and move on a little,
 * then the new ones come from 24 px beside their place and stand still after 270 ms.
 */
export function createScreenGlide(screens: number, first: number): ScreenGlide {
  let screen = first;
  let held: Held | undefined;
  let speed = 0;
  const panels = Array.from({ length: screens }, (_none, index) => panelAt(index === first));

  function standStill(): void {
    speed = 0;
    held = undefined;
    for (const [index, panel] of panels.entries()) {
      Object.assign(panel, panelAt(index === screen));
    }
  }

  return {
    get isStill() {
      return held === undefined && panels.every(isSettled);
    },
    go(to, way) {
      const from = screen;
      screen = to;
      held = undefined;
      if (way === "at-once") {
        standStill();
        return;
      }
      const side = to === from ? 0 : to > from ? -1 : 1;
      for (const [index, panel] of panels.entries()) {
        if (index === to) {
          if (panel.strength.at === 0) panel.x = still(-side * comesFrom);
          const wait = panel.strength.at === 0 ? outTime : 0;
          panel.x = move(panel.x.at, 0, wait, inTime);
          panel.strength = move(panel.strength.at, 1, wait, inTime);
        } else if (panel.strength.at > 0) {
          const far = way === "swipe" ? Math.abs(speed) * outTime : 0;
          const by = Math.min(farthest, Math.max(comesFrom, far));
          panel.x = move(panel.x.at, panel.x.at + side * by, 0, outTime, "even");
          panel.strength = move(panel.strength.at, 0, 0, outTime, "even");
        } else {
          Object.assign(panel, panelAt(false));
        }
      }
      speed = 0;
    },
    drag(by, time) {
      const panel = panels[screen];
      if (panel === undefined) return;
      held ??= { start: panel.x.at, time, at: panel.x.at };
      const isEnd = screen + (by < 0 ? 1 : -1) < 0 || screen + (by < 0 ? 1 : -1) >= screens;
      const way = isEnd ? Math.sign(by) * Math.min(mostGive, Math.abs(by) * endGive) : by;
      const x = held.start + way;
      const passed = time - held.time;
      if (passed > 0) speed = passed > pause ? 0 : (x - held.at) / passed;
      held.time = time;
      held.at = x;
      panel.x = still(x);
    },
    letGo(isAtRest) {
      held = undefined;
      const panel = panels[screen];
      if (panel !== undefined) {
        panel.x = { ...move(panel.x.at, 0, 0, backTime, "spring"), speed: isAtRest ? 0 : speed };
      }
      speed = 0;
    },
    advance(ms) {
      for (const panel of panels) {
        run(panel.x, ms);
        run(panel.strength, ms);
      }
    },
    look(index) {
      const panel = panels[index];
      return { x: panel?.x.at ?? 0, strength: panel?.strength.at ?? 0 };
    },
  };
}

const outTime = 90;
const inTime = 180;
const backTime = 420;
/** How strongly the spring pulls, per ms: next to nothing is left of its way after `backTime`. */
const springPull = 7.3 / backTime;
const comesFrom = 24;
const farthest = 48;
const endGive = 0.25;
const mostGive = 24;
/** A finger that rests this long before it lets go gives no speed, in ms. */
const pause = 60;

type Curve = "settle" | "even" | "spring";

/** One length on its way. */
interface Move {
  at: number;
  readonly from: number;
  readonly to: number;
  readonly wait: number;
  readonly time: number;
  readonly curve: Curve;
  passed: number;
  /** What the finger gave to a spring, in px per ms. */
  readonly speed?: number;
}

interface Panel {
  x: Move;
  strength: Move;
}

interface Held {
  readonly start: number;
  time: number;
  at: number;
}

function panelAt(isOpen: boolean): Panel {
  return { x: still(0), strength: still(isOpen ? 1 : 0) };
}

function still(at: number): Move {
  return { at, from: at, to: at, wait: 0, time: 0, curve: "even", passed: 0 };
}

function move(at: number, to: number, wait: number, time: number, curve: Curve = "settle"): Move {
  return { at, from: at, to, wait, time, curve, passed: 0 };
}

function isSettled({ x, strength }: Panel): boolean {
  return [x, strength].every((one) => one.passed >= one.wait + one.time);
}

function run(one: Move, ms: number): void {
  one.passed += ms;
  const share = one.time === 0 ? 1 : Math.min(1, Math.max(0, one.passed - one.wait) / one.time);
  if (share === 1) one.at = one.to;
  else if (one.curve === "spring") one.at = one.to + springAway(one, one.passed);
  else one.at = one.from + (one.to - one.from) * curves[one.curve](share);
}

/** How far a critically damped spring is from its rest, when it was let go at a speed. */
function springAway({ from, to, speed = 0 }: Move, ms: number): number {
  const away = from - to;
  return (away + (speed + springPull * away) * ms) * Math.exp(-springPull * ms);
}

const curves: Readonly<Record<Exclude<Curve, "spring">, (share: number) => number>> = {
  even: (share) => share,
  settle: (share) => 1 - (1 - share) ** 3,
};
