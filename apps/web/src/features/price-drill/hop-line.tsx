import { useEffect, useRef, useState, type RefObject } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { createVoiceClock } from "../../ride/voice-clock.ts";
import type { StageWindow } from "../../stage/stage-window.ts";
import { byWindow, drillWidth, rem } from "./price-sizes.ts";

export interface HopLineProps {
  window: StageWindow;
  hops: Hops;
}

/**
 * What a vendor's line looks like before the answer: always the same grey dashes with the same hops
 * over them, whatever the price and the voice, so nothing about the answer shows. The ring waits; while
 * the clip sounds the ball hops along.
 */
export function HopLine({ window, hops: { dash: at, ball } }: HopLineProps) {
  const line = hopLine(window);
  const { width, height, stroke, y, amp } = line;
  const dashes = Array.from({ length: dashCount }, (_, index) => index);
  const start = hopPoint(line, 0);
  return (
    <svg
      aria-hidden="true"
      data-slot="hop-line"
      data-dash={at}
      viewBox={`0 0 ${width} ${height}`}
      className="block w-full shrink-0 overflow-visible"
      style={{ height: rem(height) }}
      fill="none"
      strokeLinecap="round"
    >
      {dashes.map((index) => (
        <path
          key={index}
          d={`M${index * line.each + stroke / 2} ${y}h${line.dash}`}
          strokeWidth={stroke}
          className={at !== undefined && index <= at ? "stroke-input" : "stroke-stroke-locked"}
        />
      ))}
      {dashes.slice(at ?? 0, -1).map((index) => {
        const [from, top, to] = [index, index + 0.5, index + 1].map(
          (place) => place * line.each + line.middle,
        );
        const low = y - stroke / 2 - 10;
        return (
          <path
            key={index}
            d={`M${from} ${low}Q${top} ${y - 2 * amp + stroke / 2 + 10} ${to} ${low}`}
            strokeWidth={line.dot}
            strokeDasharray={`0.1 ${line.dotGap}`}
            className="stroke-stroke-locked"
          />
        );
      })}
      {at === undefined ? (
        <circle
          data-slot="hop-ring"
          cx={stroke / 2}
          cy={y}
          r={line.ring}
          strokeWidth={line.ring * 0.42}
          className="fill-background stroke-foreground"
        />
      ) : (
        <circle
          ref={ball}
          data-slot="hop-ball"
          cx={start.x}
          cy={start.y}
          r={line.ball}
          strokeWidth={6}
          className="fill-foreground stroke-background"
        />
      )}
    </svg>
  );
}

/** Where the ball is on a `HopLine`. */
export interface Hops {
  /** The dash it left last. `undefined` while no clip sounds. */
  readonly dash: number | undefined;
  readonly ball: RefObject<SVGCircleElement | null>;
}

export interface HopsOptions {
  playback: ClipPlayback;
  window: StageWindow;
  motion?: RideMotion | undefined;
}

/**
 * Moves the ball along a `HopLine` at an even speed over the length of the clip. The component renders
 * once for each dash, never per frame. With reduced motion the ball stands on the first dash.
 */
export function useHops({
  playback: { status, clipTime },
  window,
  motion = browserMotion,
}: HopsOptions): Hops {
  const ball = useRef<SVGCircleElement>(null);
  const line = useRef(hopLine(window));
  const [dash, setDash] = useState<number | undefined>(undefined);
  const playing = status === "playing";

  useEffect(() => {
    line.current = hopLine(window);
  }, [window]);

  useEffect(() => {
    if (!playing) return;
    const clock = createVoiceClock(clipTime);
    const isStill = motion.reduced();
    let cancel: () => void = () => undefined;
    const draw = (time: number) => {
      const clip = clock.at(time);
      if (clip !== undefined) {
        const place = isStill ? 0 : (clip.position / clip.length) * (dashCount - 1);
        const { x, y } = hopPoint(line.current, place);
        ball.current?.setAttribute("cx", `${x}`);
        ball.current?.setAttribute("cy", `${y}`);
        setDash(Math.floor(place));
      }
      cancel = motion.nextFrame(draw);
    };
    cancel = motion.nextFrame(draw);
    return () => {
      cancel();
      setDash(undefined);
    };
  }, [clipTime, motion, playing]);

  return { dash, ball };
}

export interface HopLineSize {
  readonly width: number;
  readonly height: number;
  readonly stroke: number;
  readonly ring: number;
  readonly ball: number;
  readonly amp: number;
  readonly dot: number;
  readonly dotGap: number;
  /** From the start of one dash to the next, the straight part of a dash, and its middle. */
  readonly each: number;
  readonly dash: number;
  readonly middle: number;
  /** Where the dashes lie. */
  readonly y: number;
}

/** The measures of a `HopLine`, in frame px. */
export function hopLine(window: StageWindow): HopLineSize {
  const width = drillWidth(window);
  const stroke = byWindow(window, [24, 28, 30, 30]);
  const ball = byWindow(window, [25, 29, 33, 37]);
  const amp = byWindow(window, [70, 88, 108, 160]);
  const gap = byWindow(window, [18, 22, 26, 34]);
  const each = (width + gap) / dashCount;
  return {
    width,
    height: amp + 2 * ball + 8,
    stroke,
    ring: byWindow(window, [20, 24, 27, 30]),
    ball,
    amp,
    dot: byWindow(window, [5, 5, 6, 7]),
    dotGap: byWindow(window, [13, 14, 16, 19]),
    each,
    dash: each - gap - stroke,
    middle: (each - gap) / 2,
    y: amp + ball,
  };
}

const dashCount = 8;

function hopPoint({ each, middle, y, amp }: HopLineSize, place: number) {
  const share = place - Math.floor(place);
  return { x: place * each + middle, y: y - amp * 4 * share * (1 - share) };
}
