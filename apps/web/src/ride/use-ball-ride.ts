import type { Syllable } from "@streetthai/content";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { ClipPlayback } from "../audio/use-clip-playback.ts";
import { createBallRider, type BallPhase, type BallRider } from "./ball-rider.ts";
import { browserMotion, type RideMotion } from "./ride-motion.ts";

export interface BallRideOptions {
  playback: ClipPlayback;
  /** The syllables the clip speaks, the same array on every render. */
  syllables: readonly Syllable[];
  motion?: RideMotion | undefined;
}

/** One phrase and its ball. Give it to `ToneSyllables`, and to the `PlayButton` that is the ball. */
export interface BallRide {
  readonly phase: BallPhase;
  /** Whether the ball is off the Play button, on the strokes or in the air. */
  readonly ballIsOut: boolean;
  readonly phrase: RefObject<HTMLDivElement | null>;
  readonly ball: RefObject<HTMLSpanElement | null>;
  readonly home: RefObject<HTMLButtonElement | null>;
}

/**
 * Rides the ball over a phrase's strokes while its clip plays, and sends it home when the clip ends,
 * stops or fails. The component renders when the phase changes, never per frame. The ball appears on
 * the first stroke. When no `PlayButton` takes the ride, it shrinks away at the end.
 */
export function useBallRide({
  playback: { status, clipTime },
  syllables,
  motion = browserMotion,
}: BallRideOptions): BallRide {
  const phrase = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const home = useRef<HTMLButtonElement>(null);
  const rider = useRef<BallRider | undefined>(undefined);
  const [phase, setPhase] = useState<BallPhase>("home");
  const playing = status === "playing";

  useEffect(() => {
    const created = createBallRider({
      syllables,
      clipTime,
      motion,
      onPhase: setPhase,
      stage: {
        phrase: () => phrase.current,
        ball: () => ball.current,
        home: () => home.current,
      },
    });
    rider.current = created;
    return () => created.reset();
  }, [clipTime, motion, syllables]);

  useEffect(() => {
    if (playing) rider.current?.play();
    else rider.current?.stop();
  }, [clipTime, motion, playing, syllables]);

  const ballIsOut = phase === "leaving" || phase === "riding" || phase === "returning";
  return { phase, ballIsOut, phrase, ball, home };
}
