import {
  syllableAt,
  type ClipTime,
  type SpokenLine,
  type Syllable,
  type SyllableMoment,
} from "@streetthai/content";
import { toneStrokePath } from "@streetthai/ui";
import { between, mix, pointAlong, routeHome, slowFastSlow, type Point } from "./ball-route.ts";
import type { ClipReading } from "../audio/audio-player.ts";
import type { RideMotion } from "./ride-motion.ts";
import { viewOf, type RideStage, type RideView, type Spot } from "./ride-view.ts";
import { createVoiceClock } from "./voice-clock.ts";

/**
 * Where the ball is. `home`: in Play. `waiting`: still home, until the clip sounds and runs. `leaving`:
 * growing on the first stroke, or on the one being said when the phrase appears in the middle of a
 * clip. `riding`: on the strokes. `returning`: on its way home.
 */
export type BallPhase = "home" | "waiting" | "leaving" | "riding" | "returning";

export type BallHome = "home" | "word";

export interface BallRiderOptions {
  readonly line: SpokenLine;
  readonly clipTime: () => ClipReading | undefined;
  readonly stage: RideStage;
  readonly motion: RideMotion;
  readonly onPhase: (phase: BallPhase) => void;
  /**
   * Where the ball comes from and goes. `home`: the Play button. `word`: it fades in on the first stroke as
   * soon as it is asked to play, also before the sound, rests at the end while the clip is over but the
   * word still counts as playing, and fades out where it is. Asked again on its way, it fades out there and
   * in at the start. `home` without it.
   */
  readonly from?: BallHome;
  /** The learner carried the ball into this syllable. */
  readonly onEnter?: ((index: number) => void) | undefined;
}

/** Moves one ball. Every method may be called at any moment, and the latest call wins. */
export interface BallRider {
  /** The clip was asked to play: the ball appears on the first stroke as soon as it sounds. */
  play(): void;
  /** The clip ended, stopped or failed: the ball goes home from wherever it is. */
  stop(): void;
  /** A finger takes the ball from the ring, at a point of the screen. Only while the ball is home. */
  grab(finger: Point): void;
  /** The finger moved. The ball follows on the strokes and never skips a syllable. */
  drag(finger: Point): void;
  /** The finger let go: the ball waits a moment, fades, and the ring is back. */
  letGo(): void;
  /** The phrase is going away: the ball is home at once. */
  reset(): void;
}

/**
 * Draws a ride straight onto the stage, one animation frame at a time. On the strokes the ball is
 * where `clipTime` says the voice is, smoothed between readings; the flight home, hops and growing run
 * on frame time alone.
 */
export function createBallRider({
  line,
  clipTime,
  stage,
  motion,
  onPhase,
  from: comesFrom = "home",
  onEnter,
}: BallRiderOptions): BallRider {
  const { syllables } = line;
  const clock = createVoiceClock(clipTime);
  let phase: BallPhase = "home";
  let playing = false;
  let reduced = false;
  let cancelFrame: (() => void) | undefined;
  let spot: Spot = { x: 0, y: 0, width: 0 };
  let flight: Flight = { from: undefined, fromLastRow: false };
  let voice: SyllableMoment = { index: 0, progress: 0 };
  let step: Step | undefined;
  let landedAt: number | undefined;
  let carried: Carried | undefined;
  let strength = 0;
  let lastFrame: number | undefined;
  let startsAgain = false;

  function enter(next: BallPhase): void {
    if (next === phase) return;
    phase = next;
    onPhase(next);
  }

  function requestFrame(): void {
    cancelFrame ??= motion.nextFrame((time) => {
      cancelFrame = undefined;
      draw(time);
      if (phase !== "home") requestFrame();
    });
  }

  function draw(time: number): void {
    const view = viewOf(stage);
    if (view === undefined) {
      if (!playing) enter("home");
      return;
    }
    if (carried !== undefined) {
      followFinger(view, carried, time);
      return;
    }
    const clip = playing ? clock.at(time) : undefined;
    const heard = momentAt(clip);
    if (comesFrom === "word") {
      const isOver = clip !== undefined && clip.position >= clip.length;
      fadeOnWord(view, { heard, isOver }, time);
      return;
    }
    if (heard !== undefined) {
      if (phase === "waiting" || phase === "returning") leave(heard.index);
      view.fill((index) => strokePath(syllables, heard, index));
    }
    if (phase === "leaving") growOnPhrase(view, heard ?? voice, time);
    if (phase === "riding" && heard !== undefined) ride(view, heard, time);
    if (phase === "returning") flyHome(view, time);
  }

  function fadeOnWord(view: RideView, { heard, isOver }: HeardOnWord, time: number): void {
    const change = (time - (lastFrame ?? time)) / wordFadeTime;
    lastFrame = time;
    if (startsAgain) {
      strength = Math.max(0, strength - change * 2);
      view.fade(strength);
      if (strength > 0) return;
      startsAgain = false;
      voice = { index: 0, progress: 0 };
      enter("leaving");
      return;
    }
    strength = reduced ? Number(playing) : strength + (playing ? change : -change);
    if (strength <= 0 && !playing) {
      view.fade(0);
      enter("home");
      return;
    }
    strength = Math.min(1, Math.max(0, strength));
    view.fade(strength);
    if (!playing) return;
    if (heard !== undefined) {
      voice = heard;
      enter("riding");
    }
    view.fill((index) => strokePath(syllables, voice, index));
    place(view, view.on(voice.index, reduced && !isOver ? 0.5 : voice.progress));
  }

  function momentAt(clip: ClipTime | undefined): SyllableMoment | undefined {
    return clip === undefined ? undefined : syllableAt(line, clip);
  }

  function leave(index: number): void {
    flight = { from: phase === "returning" ? spot : undefined, fromLastRow: false };
    voice = { index, progress: 0 };
    step = undefined;
    landedAt = undefined;
    enter(reduced ? "riding" : "leaving");
  }

  function growOnPhrase(view: RideView, heard: SyllableMoment, time: number): void {
    const { index } = voice;
    const to = view.on(index, heard.index === index ? heard.progress : 1);
    const share = flightShare(growTime, time);
    if (share >= 1) {
      place(view, to);
      enter("riding");
      return;
    }
    place(view, shrinkAndGrow(flight.from, to, share));
  }

  function flyHome(view: RideView, time: number): void {
    const from = flight.from ?? spot;
    const to = view.home;
    const share = reduced ? 1 : flightShare(to === undefined ? growTime : flightTime, time);
    if (share >= 1) {
      enter(playing ? "waiting" : "home");
      return;
    }
    const route = to && routeHome(from, to, view.below, flight.fromLastRow);
    if (to === undefined || route === undefined) {
      place(view, shrinkAndGrow(from, to, share));
      return;
    }
    const point = pointAlong(route, slowFastSlow(share));
    place(view, { ...point, width: flyingWidth(from.width, to.width, share) });
  }

  function flightShare(duration: number, time: number): number {
    flight.start ??= time;
    return (time - flight.start) / duration;
  }

  function ride(view: RideView, heard: SyllableMoment, time: number): void {
    const { index, progress } = heard;
    const to = view.on(index, reduced ? 0.5 : progress);
    if (index !== voice.index) {
      const sameRow = view.sameRow(voice.index, index);
      if (!sameRow) view.showRow(index, !reduced);
      const hops = sameRow && index === voice.index + 1;
      step = reduced ? undefined : { from: spot, hops, start: time };
      landedAt = undefined;
    }
    voice = heard;
    if (step !== undefined) {
      const share = (time - step.start) / (step.hops ? hopTime : growTime);
      if (share < 1) {
        place(view, step.hops ? hop(step.from, to, share) : shrinkAndGrow(step.from, to, share));
        return;
      }
      landedAt = step.hops ? progress : undefined;
      step = undefined;
    }
    const flat = landedAt === undefined ? 0 : 1 - (progress - landedAt) / roundAgainAfter;
    place(view, to, Math.min(1, Math.max(0, flat)));
  }

  function followFinger(view: RideView, ball: Carried, time: number): void {
    const passed = time - (ball.frame ?? time);
    ball.frame = time;
    if (ball.finger === undefined) {
      ball.freeAt ??= time;
      const share = (time - ball.freeAt - restTime) / fadeTime;
      if (share >= 1 || reduced) {
        endCarry(view);
        enter("home");
      } else {
        view.fade(1 - Math.max(0, share));
      }
      return;
    }
    const finger = view.toPhrase(ball.finger);
    ball.grip ??= gripOf(finger, view.on(0, 0));
    const point = { x: finger.x - ball.grip.x, y: finger.y - ball.grip.y };
    const wanted = view.nearest(point);
    if (wanted === undefined) return;
    const before = Math.min(syllables.length - 1, Math.floor(ball.along));
    const nearest = wanted.index + Math.min(wanted.progress, almostNext);
    const goesDown = ball.entered !== undefined && point.y > spot.y + spot.width;
    const target = goesDown ? Math.max(nearest, ball.along) : nearest;
    const reach = passed / syllableTime;
    ball.along =
      Math.floor(target) === before
        ? target
        : ball.along + Math.min(reach, Math.max(-reach, target - ball.along));
    const index = Math.min(syllables.length - 1, Math.floor(ball.along));
    if (ball.entered !== index) {
      if (ball.entered !== undefined && !view.sameRow(ball.entered, index)) {
        view.showRow(index, !reduced);
      }
      ball.entered = index;
      onEnter?.(index);
    }
    voice = { index, progress: Math.min(1, (ball.along - index) / almostNext) };
    view.fill((other) => strokePath(syllables, voice, other));
    spot = view.on(voice.index, voice.progress);
    view.place(spot, heldSize, heldSize);
  }

  function endCarry(view: RideView | undefined): void {
    carried = undefined;
    view?.fade(1);
  }

  function place(view: RideView, next: Spot, flat = 0): void {
    spot = next;
    view.place(next, mix(1, flatWidth, flat), mix(1, flatHeight, flat));
  }

  return {
    play() {
      if (carried !== undefined) {
        endCarry(viewOf(stage));
        enter("home");
      }
      playing = true;
      clock.restart();
      reduced = motion.reduced();
      if (comesFrom === "word") {
        startsAgain = phase !== "home" && !reduced;
        if (!startsAgain) {
          voice = { index: 0, progress: 0 };
          if (phase === "home") [strength, lastFrame] = [0, undefined];
          enter("leaving");
        }
        requestFrame();
        return;
      }
      if (phase === "home") enter("waiting");
      viewOf(stage)?.showRow(0, !reduced);
      requestFrame();
    },
    stop() {
      playing = false;
      startsAgain = false;
      if (phase === "waiting") enter("home");
      if (phase !== "leaving" && phase !== "riding") return;
      if (comesFrom === "word") {
        enter(reduced ? "home" : "returning");
        return;
      }
      const view = viewOf(stage);
      if (view === undefined) {
        enter("home");
        return;
      }
      const fromLastRow = phase === "riding" && view.sameRow(voice.index, syllables.length - 1);
      flight = { from: spot, fromLastRow };
      enter(reduced ? "home" : "returning");
    },
    grab(finger) {
      if (playing || (phase !== "home" && carried === undefined)) return;
      reduced = motion.reduced();
      viewOf(stage)?.fade(1);
      carried = { finger, along: 0 };
      enter("riding");
      requestFrame();
    },
    drag(finger) {
      if (carried?.finger !== undefined) carried.finger = finger;
    },
    letGo() {
      if (carried !== undefined) carried.finger = undefined;
    },
    reset() {
      playing = false;
      if (carried !== undefined) endCarry(viewOf(stage));
      cancelFrame?.();
      cancelFrame = undefined;
      enter("home");
    },
  };
}

const flightTime = 340;
const hopTime = 70;
const growTime = 2 * hopTime;
const wordFadeTime = 120;
const flyingBall = 22;
const resizeShare = 0.3;
/** The least time a carried ball spends on a syllable that the finger runs past. */
const syllableTime = 120;
/** The end of a stroke, just short of the start of the next one. */
const almostNext = 0.999;
const heldSize = 1.1;
const restTime = 500;
const fadeTime = 180;
const flatWidth = 1.3;
const flatHeight = 0.72;
const roundAgainAfter = 0.25;
const hopHeight = 0.25;

interface Flight {
  /** Where the ball was in sight. `undefined` when it starts from Play. */
  readonly from: Spot | undefined;
  readonly fromLastRow: boolean;
  start?: number;
}

interface Carried {
  /** Where the finger is on the screen. `undefined` once it let go. */
  finger: Point | undefined;
  /** How far along the phrase the ball is, in syllables. */
  along: number;
  /** From the ball to the finger, so that the ball does not jump under it. */
  grip?: Point;
  entered?: number;
  frame?: number;
  freeAt?: number;
}

interface HeardOnWord {
  readonly heard: SyllableMoment | undefined;
  readonly isOver: boolean;
}

interface Step {
  readonly from: Spot;
  readonly hops: boolean;
  readonly start: number;
}

function gripOf(finger: Point, ball: Point): Point {
  return { x: finger.x - ball.x, y: finger.y - ball.y };
}

function strokePath(
  syllables: readonly Syllable[],
  heard: SyllableMoment,
  index: number,
): string | undefined {
  const tone = syllables[index]?.tone;
  if (tone === undefined || index > heard.index) return undefined;
  return toneStrokePath(tone, index === heard.index ? heard.progress : 1);
}

function flyingWidth(from: number, to: number, share: number): number {
  if (share < resizeShare) return mix(from, flyingBall, share / resizeShare);
  return mix(flyingBall, to, Math.max(0, share - (1 - resizeShare)) / resizeShare);
}

function shrinkAndGrow(from: Spot | undefined, to: Spot | undefined, share: number): Spot {
  if (from === undefined) return { ...(to ?? nowhere), width: (to?.width ?? 0) * share };
  if (to === undefined) return { ...from, width: from.width * (1 - share) };
  return share < 0.5
    ? { ...from, width: from.width * (1 - 2 * share) }
    : { ...to, width: to.width * (2 * share - 1) };
}

function hop(from: Spot, to: Spot, share: number): Spot {
  const { x, y } = between(from, to, share);
  const lift = Math.sin(Math.PI * share) * hopHeight * to.width;
  return { x, y: y - lift, width: mix(from.width, to.width, share) };
}

const nowhere: Spot = { x: 0, y: 0, width: 0 };
