import { Link, type LinkProps } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { logoPaths } from "../lib/logo-paths.ts";
import { browserMotion, type RideMotion } from "../ride/ride-motion.ts";
import { keepFocus } from "../stage/stage-keys.ts";
import { ballHome, createLogoRide, type LogoPose } from "./logo-ride.ts";

export interface RailLogoProps {
  motion?: RideMotion | undefined;
  to?: LinkProps["to"];
}

/**
 * The mark at the top of the rail, which goes Home. A press sends its ball over the letter, as it rides
 * over a phrase, and back into the ring; more presses knock it up on the way.
 */
export function RailLogo({ motion = browserMotion, to = "/" }: RailLogoProps) {
  const letter = useRef<SVGGElement>(null);
  const ball = useRef<SVGPathElement>(null);
  const [ride] = useState(createLogoRide);
  const frame = useRef<(() => void) | undefined>(undefined);

  useEffect(
    () => () => {
      frame.current?.();
      frame.current = undefined;
    },
    [],
  );

  function move(change: () => void) {
    if (motion.reduced()) return;
    change();
    if (frame.current !== undefined) return;
    let last: number | undefined;
    const draw = (time: number) => {
      const isMoving = ride.step(last === undefined ? 8 : Math.min(longestFrame, time - last));
      last = time;
      paint(letter.current, ball.current, ride.pose());
      frame.current = isMoving ? motion.nextFrame(draw) : undefined;
    };
    frame.current = motion.nextFrame(draw);
  }

  return (
    <Link
      to={to}
      aria-label="StreetThai"
      tabIndex={-1}
      draggable={false}
      onMouseDown={keepFocus}
      onPointerEnter={({ pointerType }) => {
        if (pointerType === "mouse") move(() => ride.hover(true));
      }}
      onPointerLeave={() =>
        move(() => {
          ride.hover(false);
          ride.hold(false);
        })
      }
      onPointerDown={({ button }) => {
        if (button === 0) move(() => ride.hold(true));
      }}
      onPointerUp={() => move(() => ride.hold(false))}
      onPointerCancel={() => move(() => ride.hold(false))}
      onClick={() => move(() => ride.press())}
      className="mb-4 flex h-13 shrink-0 items-center justify-center rounded-xl px-2 transition-opacity duration-150 motion-reduce:active:opacity-60"
    >
      <svg
        aria-hidden="true"
        viewBox="16 23 88 70"
        className="h-[2.025rem] w-[2.55rem] overflow-visible"
      >
        <g ref={letter} data-logo-letter="">
          <path fill="currentColor" fillRule="evenodd" d={`${logoPaths.letter} ${ring}`} />
          <path ref={ball} data-logo-ball="" fill="var(--brand-red)" d={logoPaths.ball} />
        </g>
      </svg>
    </Link>
  );
}

/** The opening behind the ball, a little smaller than the ball so that no seam shows at rest. */
const ring = "M24.48 42.04 a10.5 10.5 0 0 1 21 0 a10.5 10.5 0 0 1 -21 0 Z";

/** In ms. A busy page slows the ride instead of skipping a part of it. */
const longestFrame = 34;

function paint(letter: SVGGElement | null, ball: SVGPathElement | null, pose: LogoPose): void {
  const { width, height, lean, ballSize } = pose;
  const { x, y } = pose.ball;
  letter?.setAttribute(
    "transform",
    `translate(60 93) rotate(${round(lean)}) scale(${round(width)} ${round(height)}) translate(-60 -93)`,
  );
  ball?.setAttribute(
    "transform",
    `translate(${round(x)} ${round(y)}) scale(${round(ballSize / width)} ${round(ballSize / height)}) translate(${-ballHome.x} ${-ballHome.y})`,
  );
}

function round(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}
