import type { Syllable } from "@streetthai/content";
import { toneStrokePoint } from "@streetthai/ui";
import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { toneStroke } from "../../stage/tune-strokes.tsx";

export interface DishTuneProps {
  syllables: readonly Syllable[];
  size: TuneSize;
  /** How many times larger the tune is while the pointer is on its dish. */
  growth: number;
  /** Whether the ball rides: the strokes ahead wait in grey and take their colour as it passes. */
  riding: boolean;
}

/** The width of one syllable, the height of the mark and its line, in frame px. */
export interface TuneSize {
  readonly step: number;
  readonly height: number;
  readonly line: number;
}

/**
 * The tone strokes of a dish as a small mark that performs under the pointer: it grows, and a ball rides
 * it once from the first syllable to the end of the last, where it waits. With reduced motion the ball is
 * at the end at once.
 */
export function DishTune({ syllables, size, growth, riding }: DishTuneProps) {
  const tune = useRef<SVGSVGElement>(null);
  const { step, height, line } = size;
  const width = step * syllables.length - line / 2;
  const scale = riding ? growth : 1;
  const stroke = riding ? (line * (1 + growth)) / 2 / growth : line;

  useLayoutEffect(() => {
    if (!riding || tune.current === null || prefersReducedMotion()) return;
    const rides = startRide(tune.current, syllables, size);
    return () => {
      for (const ride of rides) ride.cancel();
    };
  }, [riding, size, syllables]);

  return (
    <svg
      ref={tune}
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 origin-left overflow-visible transition-[scale,stroke-width] duration-200 ease-settle"
      style={{ width: `${width / 16}rem`, height: `${height / 16}rem`, scale, strokeWidth: stroke }}
      fill="none"
      strokeLinecap="round"
    >
      {syllables.map(({ tone }, index) => {
        const path = strokePath(syllables, size, index);
        return (
          <g key={index} data-slot="dish-stroke">
            {riding && (
              <path d={path} className="stroke-muted-foreground opacity-25 dark:opacity-36" />
            )}
            <path
              d={path}
              data-ridden=""
              pathLength={1}
              strokeDasharray={riding ? "1 2" : undefined}
              className={toneStroke[tone]}
            />
          </g>
        );
      })}
      {riding && (
        <circle
          data-slot="dish-ball"
          r={stroke * 1.25}
          strokeWidth={2.5 / growth}
          className="fill-foreground stroke-tab-pill"
          style={{ transform: moveTo(pointOn(syllables, size, syllables.length)) }}
        />
      )}
    </svg>
  );
}

const syllableTime = 200;
const samples = 8;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** The point after `ridden` syllables, in frame px. */
function pointOn(
  syllables: readonly Syllable[],
  { step, height, line }: TuneSize,
  ridden: number,
): Point {
  const index = Math.min(syllables.length - 1, Math.floor(ridden));
  const { x, y } = toneStrokePoint(syllables[index]?.tone ?? "mid", ridden - index);
  return {
    x: index * step + line / 2 + x * (step - line * 1.5),
    y: line / 2 + (y - 0.04) * (height - line),
  };
}

function strokePath(syllables: readonly Syllable[], size: TuneSize, index: number): string {
  const start = pointOn(syllables, size, index);
  const middle = pointOn(syllables, size, index + 0.5);
  const wide = 2 * (middle.x - start.x);
  const { y: end } = pointOn(syllables.slice(0, index + 1), size, index + 1);
  const turn = 2 * middle.y - (start.y + end) / 2;
  return `M${start.x} ${start.y}Q${middle.x} ${turn} ${start.x + wide} ${end}`;
}

function moveTo({ x, y }: Point): string {
  return `translate(${x}px, ${y}px)`;
}

function startRide(
  tune: SVGSVGElement,
  syllables: readonly Syllable[],
  size: TuneSize,
): readonly Animation[] {
  const steps = syllables.length * samples;
  const ball = tune.querySelector("circle")?.animate(
    Array.from({ length: steps + 1 }, (_, index) => ({
      transform: moveTo(pointOn(syllables, size, index / samples)),
    })),
    { duration: syllables.length * syllableTime },
  );
  const strokes = [...tune.querySelectorAll("[data-ridden]")].map((path, index) =>
    path.animate(
      { strokeDashoffset: [1.05, 0] },
      { delay: index * syllableTime, duration: syllableTime, fill: "backwards" },
    ),
  );
  return ball === undefined ? strokes : [ball, ...strokes];
}
