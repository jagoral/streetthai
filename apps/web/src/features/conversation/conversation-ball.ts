import { syllableAt, type SpokenLine } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint } from "@streetthai/ui";
import type { ClipReading } from "../../audio/audio-player.ts";
import type { Point } from "../../ride/ball-route.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { createVoiceClock } from "../../ride/voice-clock.ts";
import { flightOf, type Flight, type FlightKind } from "./ball-flight.ts";
import { zoomOf } from "./use-page-room.ts";
import type { FittedConversationLine } from "./line-fit.ts";

/** Where the ball belongs now. */
export interface BallGoal {
  /** The element of the line, marked with `data-line`. */
  readonly line: string;
  readonly fitted: FittedConversationLine;
  readonly spoken: SpokenLine;
  /** The stroke on which it rests, and how far along it. */
  readonly stroke: number;
  readonly progress: 0 | 1;
  /** Whether it opens into the ring, which says that it is the Learner's turn. */
  readonly isRing: boolean;
  /** Whether the voice moves it. */
  readonly isRiding: boolean;
  /** Whether the line is said as soon as the ball is there. */
  readonly isWaiting: boolean;
  /** Who has it. Another one gets it with a throw. */
  readonly holder: string;
  readonly isBack: boolean;
}

export interface BallStage {
  readonly root: () => HTMLElement | null;
  readonly ball: () => HTMLElement | null;
}

export interface ConversationBallOptions {
  readonly stage: BallStage;
  readonly motion: RideMotion;
  /** Hears that the ball is where a line that waits begins. */
  readonly onLanded: () => void;
}

export interface ConversationBall {
  /** The page changed, or was laid out again. Without a goal the ball goes away. */
  show(goal: BallGoal | undefined, clipTime: () => ClipReading | undefined): void;
  /** The page went back to its top. The ball stays where it is seen, `by` px higher on the page. */
  rise(by: number): void;
  /** The way of a throw that has just begun, by which words appear in the wake of the ball. */
  thrown(): Thrown | undefined;
  end(): void;
}

export interface Thrown {
  readonly from: Point;
  readonly to: Point;
}

/**
 * Moves the one ball of the conversation. It writes to the ball and to the strokes that it fills, one frame at
 * a time. A new goal starts from where the ball is, with the speed that it has.
 */
export function createConversationBall({
  stage,
  motion,
  onLanded,
}: ConversationBallOptions): ConversationBall {
  let goal: BallGoal | undefined;
  let spot: Spot | undefined;
  let speed: Point = { x: 0, y: 0 };
  let moving: Moving | undefined;
  let read = silent;
  const clock = createVoiceClock(() => read());
  let ride: Ride | undefined;
  let hole = 0;
  let size = 0;
  let landed: number | undefined;
  let hasRipple = false;
  let last: number | undefined;
  let cancel: (() => void) | undefined;
  let throwNow: Thrown | undefined;
  /** How long the goal has waited for the ball to be there, and how long it has to, in ms. */
  let waited = 0;
  let wait: number | undefined;

  function placeOf(at: BallGoal, stroke: number, progress: number): Spot | undefined {
    const root = stage.root();
    const line = root?.querySelector(`[data-line="${at.line}"]`);
    const { strokes, size: lengths } = at.fitted;
    const drawn = strokes[stroke];
    if (!root || !line || drawn === undefined) return undefined;
    const [outer, inner] = [root.getBoundingClientRect(), line.getBoundingClientRect()];
    const zoom = zoomOf(root);
    const point = toneStrokePoint(drawn.tone ?? "mid", progress);
    return {
      x: (inner.left - outer.left) / zoom + drawn.x + point.x * drawn.width,
      y: (inner.top - outer.top) / zoom + drawn.y + point.y * lengths.high,
      width: lengths.ball,
    };
  }

  function request(): void {
    cancel ??= motion.nextFrame((time) => {
      cancel = undefined;
      draw(time);
    });
  }

  function draw(time: number): void {
    const sinceLast = time - (last ?? time);
    const passed = Math.min(longestFrame, sinceLast);
    last = time;
    const before = spot;
    const isBusy = moving === undefined ? follow(time, passed) : fly(passed);
    if (before !== undefined && spot !== undefined && passed > 0)
      speed = { x: (spot.x - before.x) / passed, y: (spot.y - before.y) / passed };
    if (moving === undefined && ride === undefined) speed = { x: 0, y: 0 };
    const isChanging = change(passed);
    write();
    if (moving === undefined && wait !== undefined) {
      waited += sinceLast;
      if (waited >= wait) {
        wait = undefined;
        onLanded();
      }
    }
    if (isBusy || isChanging || wait !== undefined) request();
    else last = undefined;
  }

  function fly(passed: number): boolean {
    if (moving === undefined) return false;
    moving.time += passed;
    const { flight, time, from, to } = moving;
    const share = Math.min(1, time / flight.ms);
    spot = { ...flight.at(time), width: from + (to.width - from) * share };
    if (share < 1) return true;
    const { isThrow } = moving;
    spot = to;
    moving = undefined;
    throwNow = undefined;
    if (isThrow) landed = 0;
    if (isThrow && goal?.isRing === true) hasRipple = true;
    if (ride !== undefined) ride = { ...ride, hop: 1, from: to };
    return true;
  }

  /** Keeps the ball on the stroke that the voice is on. */
  function follow(time: number, passed: number): boolean {
    if (goal === undefined || !goal.isRiding || ride === undefined) return false;
    const heard = clock.at(time);
    if (heard === undefined) return true;
    const { index, progress } = syllableAt(goal.spoken, heard) ?? { index: 0, progress: 0 };
    const isReduced = motion.reduced();
    fill(goal, index, isReduced ? 1 : progress);
    const to = placeOf(goal, index, isReduced ? 0.5 : progress);
    if (to === undefined) return true;
    if (index !== ride.index) {
      ride = { index, hop: isReduced || spot === undefined ? 0 : 1, from: spot ?? to };
    }
    ride.hop = Math.max(0, ride.hop - passed / hopTime);
    const { hop, from } = ride;
    spot = {
      x: to.x + (from.x - to.x) * hop,
      y: to.y + (from.y - to.y) * hop - Math.sin(Math.PI * hop) * to.width * 0.12,
      width: to.width,
    };
    return true;
  }

  function change(passed: number): boolean {
    const isOpen = goal?.isRing === true && moving === undefined;
    const isThere = goal !== undefined;
    hole = nearer(hole, isOpen ? 1 : 0, passed / (isOpen ? holeOpens : holeCloses));
    size = nearer(size, isThere ? 1 : 0, passed / (isThere ? growTime : shrinkTime));
    if (landed !== undefined) {
      landed += passed;
      if (landed >= squashTime) landed = undefined;
    }
    return hole !== (isOpen ? 1 : 0) || size !== (isThere ? 1 : 0) || landed !== undefined;
  }

  function fill(at: BallGoal, index: number, progress: number): void {
    const line = stage.root()?.querySelector(`[data-line="${at.line}"]`);
    for (const [stroke, { tone }] of at.fitted.strokes.entries()) {
      const path = line?.querySelector(`[data-stroke="${stroke}"] [data-slot="tone-fill"]`);
      if (!path) continue;
      if (tone === undefined || stroke > index) path.removeAttribute("d");
      else path.setAttribute("d", toneStrokePath(tone, stroke === index ? progress : 1));
    }
  }

  function write(): void {
    const ball = stage.ball();
    if (ball === null) return;
    ball.style.visibility = spot === undefined || size === 0 ? "hidden" : "";
    if (spot === undefined) return;
    const [wide, high] = squash(landed);
    const scale = (spot.width / ballBox) * (motion.reduced() ? 1 : 0.4 + 0.6 * size);
    ball.style.opacity = size === 1 ? "" : `${size}`;
    ball.style.transform = `translate(${spot.x}px, ${spot.y}px) translate(-50%, -50%) scale(${scale * wide}, ${scale * high})`;
    ball.style.setProperty("--hole", `${hole}`);
    ball.dataset["look"] = goal?.isRing === true && moving === undefined ? "ring" : "ball";
    if (hasRipple) {
      hasRipple = false;
      delete ball.dataset["ripple"];
      ball.getBoundingClientRect();
      ball.dataset["ripple"] = "";
    }
  }

  function kindOf(next: BallGoal): FlightKind {
    if (moving !== undefined) return "bend";
    if (goal === undefined || goal.line === next.line) return "back";
    return goal.holder === next.holder ? "low" : "throw";
  }

  return {
    show(next, clipTime) {
      read = clipTime;
      const target = next && placeOf(next, next.stroke, next.progress);
      const hasRidden = goal?.isRiding === true && next?.isRiding !== true;
      const isSame =
        goal !== undefined && next !== undefined && placeKey(goal) === placeKey(next) && !hasRidden;
      if (next !== undefined && target !== undefined && !(isSame && next.isRiding)) {
        ride = undefined;
        if (spot === undefined) size = 1;
        const isNew = spot === undefined || size === 0;
        if (next.isWaiting && !(isSame && goal?.isWaiting === true)) {
          const isThrow = !isNew && moving === undefined && kindOf(next) === "throw";
          [waited, wait] = [
            0,
            motion.reduced() ? reducedWait : isNew ? afterEntry : isThrow ? afterLanding : 0,
          ];
        }
        if (spot === undefined || size === 0 || motion.reduced()) {
          spot = target;
          moving = undefined;
        } else if (!isSame) {
          const kind = kindOf(next);
          const lift = next.isBack ? 1.5 : 1;
          const flight = flightOf({ from: spot, to: target, kind, speed, lift });
          moving = { flight, time: 0, from: spot.width, to: target, isThrow: kind === "throw" };
          throwNow = kind === "throw" ? { from: spot, to: target } : undefined;
        } else if (moving === undefined) spot = target;
        else if (Math.hypot(moving.to.x - target.x, moving.to.y - target.y) > 0.5) {
          const flight = flightOf({ from: spot, to: target, kind: "bend", speed });
          moving = { ...moving, flight, time: 0, from: spot.width, to: target };
        }
      }
      if (next?.isWaiting !== true) wait = undefined;
      const wasRiding = goal?.isRiding === true;
      goal = next;
      if (next?.isRiding === true && !wasRiding) {
        clock.restart();
        ride = { index: 0, hop: 0, from: spot ?? nowhere };
        fill(next, -1, 0);
      }
      if (motion.reduced()) {
        [hole, size] = [Number(next?.isRing === true), Number(next !== undefined)];
      }
      write();
      request();
    },
    rise(by) {
      if (spot !== undefined) spot = { ...spot, y: spot.y - by };
      if (moving === undefined || spot === undefined) return;
      const flight = flightOf({ from: spot, to: moving.to, kind: "bend", speed });
      moving = { ...moving, flight, time: 0, from: spot.width };
    },
    thrown: () => throwNow,
    end() {
      cancel?.();
      cancel = undefined;
    },
  };
}

/** The width of the element of the ball, in px. */
export const ballBox = 40;

interface Spot extends Point {
  readonly width: number;
}

interface Moving {
  readonly flight: Flight;
  time: number;
  readonly from: number;
  readonly to: Spot;
  readonly isThrow: boolean;
}

interface Ride {
  readonly index: number;
  /** What is left of a hop from the stroke before, from 1 to 0. */
  hop: number;
  readonly from: Spot;
}

const nowhere: Spot = { x: 0, y: 0, width: 0 };
/** The ball moves on by no more than this in one frame, so a late frame is no jump. A wait counts the whole time. */
const longestFrame = 34;
const hopTime = 70;
const holeOpens = 160;
const holeCloses = 90;
const growTime = 220;
const shrinkTime = 140;
const squashTime = 240;
const reducedWait = 320;
/** The moment between the landing and the voice, in ms. */
const afterLanding = 120;
/** The time in which the page slides in, before the first line is said, in ms. */
const afterEntry = 400;

const silent = (): ClipReading | undefined => undefined;

/** The place where a goal rests. While the voice moves the ball, it starts from the start of the line. */
function placeKey({ line, stroke, progress }: BallGoal): string {
  return `${line} ${stroke} ${progress}`;
}

function nearer(from: number, to: number, by: number): number {
  return from < to ? Math.min(to, from + by) : Math.max(to, from - by);
}

/** How wide and high the ball is while it lands with its weight. */
function squash(time: number | undefined): readonly [number, number] {
  if (time === undefined) return [1, 1];
  const share = time / squashTime;
  if (share < 0.5) return [1.12 - 0.3 * share, 0.88 + 0.32 * share];
  return [0.97 + 0.06 * (share - 0.5), 1.04 - 0.08 * (share - 0.5)];
}
