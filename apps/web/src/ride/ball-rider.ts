import {
  syllableAt,
  type ClipTime,
  type SpokenLine,
  type Syllable,
  type SyllableMoment,
} from "@streetthai/content";
import { toneStrokePath } from "@streetthai/ui";
import { between, mix, pointAlong, routeHome } from "./ball-route.ts";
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

export interface BallRiderOptions {
  readonly line: SpokenLine;
  readonly clipTime: () => ClipReading | undefined;
  readonly stage: RideStage;
  readonly motion: RideMotion;
  readonly onPhase: (phase: BallPhase) => void;
}

/** Moves one ball. Every method may be called at any moment, and the latest call wins. */
export interface BallRider {
  /** The clip was asked to play: the ball appears on the first stroke as soon as it sounds. */
  play(): void;
  /** The clip ended, stopped or failed: the ball goes home from wherever it is. */
  stop(): void;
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
    const heard = playing ? momentAt(clock.at(time)) : undefined;
    if (heard !== undefined) {
      if (phase === "waiting" || phase === "returning") leave(heard.index);
      view.fill((index) => strokePath(syllables, heard, index));
    }
    if (phase === "leaving") growOnPhrase(view, heard ?? voice, time);
    if (phase === "riding" && heard !== undefined) ride(view, heard, time);
    if (phase === "returning") flyHome(view, time);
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

  function place(view: RideView, next: Spot, flat = 0): void {
    spot = next;
    view.place(next, mix(1, flatWidth, flat), mix(1, flatHeight, flat));
  }

  return {
    play() {
      playing = true;
      clock.restart();
      reduced = motion.reduced();
      if (phase === "home") enter("waiting");
      viewOf(stage)?.showRow(0, !reduced);
      requestFrame();
    },
    stop() {
      playing = false;
      if (phase === "waiting") enter("home");
      if (phase !== "leaving" && phase !== "riding") return;
      const view = viewOf(stage);
      if (view === undefined) {
        enter("home");
        return;
      }
      const fromLastRow = phase === "riding" && view.sameRow(voice.index, syllables.length - 1);
      flight = { from: spot, fromLastRow };
      enter(reduced ? "home" : "returning");
    },
    reset() {
      playing = false;
      cancelFrame?.();
      cancelFrame = undefined;
      enter("home");
    },
  };
}

const flightTime = 340;
const hopTime = 70;
const growTime = 2 * hopTime;
const flyingBall = 22;
const resizeShare = 0.3;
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

interface Step {
  readonly from: Spot;
  readonly hops: boolean;
  readonly start: number;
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

function slowFastSlow(share: number): number {
  return share * share * (3 - 2 * share);
}

const nowhere: Spot = { x: 0, y: 0, width: 0 };
