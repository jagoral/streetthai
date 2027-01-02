import type { SpokenLine } from "@streetthai/content";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from "react";
import type { AudioPlayer } from "../audio/audio-player.ts";
import type { ClipPlayback } from "../audio/use-clip-playback.ts";
import { createBallRider, type BallHome, type BallPhase, type BallRider } from "./ball-rider.ts";
import { useRingLean } from "./use-ring-lean.ts";
import { browserMotion, type RideMotion } from "./ride-motion.ts";

export interface BallRideOptions {
  playback: Pick<ClipPlayback, "status" | "clipTime">;
  /** The line the clip speaks, the same object on every render. */
  line: SpokenLine;
  motion?: RideMotion | undefined;
  /** Where the ball comes from and goes, the Play button without it. */
  from?: BallHome;
  /** Another number sends a ball that is on its word back to the start of it. */
  turn?: number;
  /** Lets the learner carry the ball along the strokes with a finger, and plays each syllable it enters. */
  carry?: AudioPlayer | undefined;
}

/** What every ride under it moves with, unless a ride is given its own. */
export const RideMotionContext = createContext(browserMotion);

/** One phrase and its ball. Give it to `ToneSyllables`, and to the `PlayButton` that is the ball. */
export interface BallRide {
  readonly phase: BallPhase;
  /** Whether the ball is off the Play button, on the strokes or in the air. */
  readonly ballIsOut: boolean;
  readonly phrase: RefObject<HTMLDivElement | null>;
  readonly ball: RefObject<HTMLSpanElement | null>;
  readonly home: RefObject<HTMLButtonElement | null>;
  /** The handlers of the place where a finger takes the ball. `undefined` when it cannot be carried. */
  readonly handle?: BallHandle | undefined;
  /** Puts the ball back in Play at once, when the phrase slides away under it. */
  readonly endNow: () => void;
}

export type BallHandle = Pick<
  ComponentProps<"span">,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel"
>;

/**
 * Rides the ball over a phrase's strokes while its clip plays, and sends it home when the clip ends,
 * stops or fails. The component renders when the phase changes, never per frame. The ball appears on
 * the first stroke. When no `PlayButton` takes the ride, it shrinks away at the end.
 */
export function useBallRide({
  playback: { status, clipTime },
  line,
  motion: own,
  from = "home",
  turn = 0,
  carry,
}: BallRideOptions): BallRide {
  const inherited = useContext(RideMotionContext);
  const motion = own ?? inherited;
  const phrase = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const home = useRef<HTMLButtonElement>(null);
  const rider = useRef<BallRider | undefined>(undefined);
  const [phase, setPhase] = useState<BallPhase>("home");
  const playing = status === "playing";

  useEffect(() => {
    const created = createBallRider({
      line,
      clipTime,
      motion,
      onPhase: setPhase,
      from,
      onEnter: (index) => {
        if (line.syllables[index]?.ownScale !== undefined) return;
        const { url, timing } = line.clip ?? {};
        const [start, end] = [timing?.starts[index], timing?.ends[index]];
        if (url !== undefined && start !== undefined && end !== undefined) {
          carry?.playPart(url, { from: start, to: end });
        }
      },
      stage: {
        phrase: () => phrase.current,
        ball: () => ball.current,
        home: () => home.current,
      },
    });
    rider.current = created;
    return () => created.reset();
  }, [carry, clipTime, from, line, motion]);

  useEffect(() => {
    if (playing) rider.current?.play();
    else rider.current?.stop();
  }, [carry, clipTime, from, line, motion, playing, turn]);

  const canCarry = carry !== undefined && line.clip?.timing !== undefined;
  useRingLean({ phrase, tone: canCarry ? line.syllables[0]?.tone : undefined });
  const handle = useMemo(() => (canCarry ? handleOf(rider) : undefined), [canCarry]);

  const endNow = useCallback(() => rider.current?.reset(), []);

  const ballIsOut = phase === "leaving" || phase === "riding" || phase === "returning";
  return { phase, ballIsOut, phrase, ball, home, handle, endNow };
}

function handleOf(rider: RefObject<BallRider | undefined>): BallHandle {
  const letGo = () => rider.current?.letGo();
  return {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      rider.current?.grab({ x: event.clientX, y: event.clientY });
    },
    onPointerMove(event) {
      if (event.isPrimary) rider.current?.drag({ x: event.clientX, y: event.clientY });
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
  };
}
