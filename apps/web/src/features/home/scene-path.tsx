import type { PhraseSummary, Voice } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint, type Tone } from "@streetthai/ui";
import { Fragment, useLayoutEffect, useRef } from "react";
import { asTitle } from "../../lib/as-title.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import { toneStroke } from "../../stage/tone-stroke.ts";

export interface ScenePathProps {
  phrases: readonly PhraseSummary[];
  /** Writes the name of each phrase under its stroke, on a phone with room for it. */
  hasNames?: boolean;
  voice: Voice;
  /** The place of the next phrase, where the ball waits. After the last one it is at the end of the path. */
  next: number;
  /** The ids of the phrases that are done. Their strokes have their colour, also those after the ball. */
  done: ReadonlySet<string>;
  /** Whether every phrase is done. Then all strokes keep their colour, and only the ball moves. */
  isRepeat: boolean;
  /** Lets the ball ride the stroke before the next one when the path appears, and colour it. */
  rides: boolean;
}

/**
 * The phrases of a Scene, or the old ones of today, as one path: a stroke for each, in the tone of its first syllable, three in a
 * row and joined by thin links. On a phone held sideways the rows stand beside each other.
 */
export function ScenePath({
  phrases,
  hasNames = false,
  voice,
  next,
  done,
  isRepeat,
  rides,
}: ScenePathProps) {
  const tones = phrases.map((phrase) => phrase.tones[voice]);
  const rows = Array.from({ length: Math.ceil(tones.length / perRow) }, (_, row) =>
    tones.slice(row * perRow, (row + 1) * perRow),
  );
  const path = useRide({ tones, next, isRepeat, rides });

  return (
    <div
      ref={path}
      aria-hidden="true"
      data-slot="scene-path"
      className="flex flex-1 flex-col justify-center px-1 py-2 sideways:flex-row tall:py-4 sideways:items-center"
    >
      {rows.map((row, rowIndex) => (
        <Fragment key={rowIndex}>
          {rowIndex > 0 && (
            <span className="max-h-9 min-h-3 flex-1 sideways:max-h-none sideways:min-h-0 sideways:w-7 sideways:flex-none" />
          )}
          <div
            className={cn(
              "flex max-h-28 min-h-12 flex-9999 sideways:h-12 sideways:flex-1",
              hasNames && "tall:max-h-18",
            )}
          >
            {Array.from({ length: perRow }, (_, column) => {
              const index = rowIndex * perRow + column;
              const tone = row[column];
              const after = row[column + 1];
              return (
                <Fragment key={column}>
                  <span
                    data-tune={tone && `phrases/${phrases[index]?.id}`}
                    className="relative z-1 min-w-0 flex-1"
                  >
                    {tone !== undefined && (
                      <>
                        <PathStroke
                          tone={tone}
                          done={isRepeat || done.has(phrases[index]?.id ?? "")}
                        />
                        {index === next && <PathBall tone={tone} slot="path-ball" />}
                        {index === tones.length - 1 && next === tones.length && (
                          <PathBall tone={tone} slot="path-ball" isAtEnd />
                        )}
                        {rides && leavesRow(index, next) && (
                          <PathBall tone={tone} slot="path-ball-leaving" />
                        )}
                      </>
                    )}
                  </span>
                  {column < perRow - 1 && (
                    <span className="relative w-5 shrink-0">
                      {tone !== undefined && after !== undefined && (
                        <PathLink from={tone} to={after} />
                      )}
                    </span>
                  )}
                </Fragment>
              );
            })}
          </div>
          {hasNames && (
            <div className="hidden shrink-0 gap-5 pt-3 tall:flex">
              {Array.from({ length: perRow }, (_, column) => {
                const phrase = phrases[rowIndex * perRow + column];
                return (
                  <span
                    key={column}
                    data-slot={phrase && "path-name"}
                    className="line-clamp-2 min-h-9 min-w-0 flex-1 text-ui-sm leading-4.5 text-muted-foreground"
                  >
                    {phrase && asTitle(phrase.meaning)}
                  </span>
                );
              })}
            </div>
          )}
        </Fragment>
      ))}
    </div>
  );
}

/** Whether the stroke at `index` is the last of its row and the next phrase stands in the row below. */
function leavesRow(index: number, next: number): boolean {
  return index === next - 1 && next % perRow === 0;
}

interface PathStrokeProps {
  tone: Tone;
  done: boolean;
}

function PathStroke({ tone, done }: PathStrokeProps) {
  return (
    <>
      <StrokeLine tone={tone} className="stroke-stroke-locked" slot="path-stroke" />
      {done && <StrokeLine tone={tone} className={toneStroke[tone]} slot="path-stroke-done" />}
    </>
  );
}

interface StrokeLineProps {
  tone: Tone;
  className: string;
  slot: string;
}

function StrokeLine({ tone, className, slot }: StrokeLineProps) {
  return (
    <svg
      data-slot={slot}
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full overflow-visible"
      fill="none"
      strokeWidth={13}
      strokeLinecap="round"
    >
      <path d={toneStrokePath(tone)} vectorEffect="non-scaling-stroke" className={className} />
    </svg>
  );
}

interface PathLinkProps {
  from: Tone;
  to: Tone;
}

function PathLink({ from, to }: PathLinkProps) {
  const start = toneStrokePoint(from, 1).y;
  const end = toneStrokePoint(to, 0).y;
  return (
    <svg
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full overflow-visible"
      fill="none"
      strokeWidth={3}
      strokeLinecap="round"
    >
      <path
        d={`M0 ${start}C0.7 ${start} 0.3 ${end} 1 ${end}`}
        vectorEffect="non-scaling-stroke"
        className="stroke-stroke-link"
      />
    </svg>
  );
}

interface PathBallProps {
  tone: Tone;
  slot: "path-ball" | "path-ball-leaving";
  isAtEnd?: boolean;
}

/** The ball at the start of a stroke, or at its end. The one that leaves a row shows only while it rides. */
function PathBall({ tone, slot, isAtEnd = false }: PathBallProps) {
  const { x, y } = toneStrokePoint(tone, isAtEnd ? 1 : 0);
  return (
    <span
      data-slot={slot}
      className="absolute z-1 size-8.5 -translate-1/2 rounded-full bg-primary ring-4 ring-background data-[slot=path-ball-leaving]:opacity-0"
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    />
  );
}

interface RidePlan extends Pick<ScenePathProps, "next" | "isRepeat" | "rides"> {
  tones: readonly Tone[];
}

/** Plays the ride once, when the path appears. */
function useRide(wanted: RidePlan) {
  const path = useRef<HTMLDivElement>(null);
  const plan = useRef(wanted);

  useLayoutEffect(() => {
    const { tones: all, next: to, isRepeat, rides } = plan.current;
    const before = all[to - 1];
    const after = all[to];
    if (!rides || before === undefined || after === undefined || prefersReducedMotion()) return;
    const part = (slot: string) => path.current?.querySelector(`[data-slot="${slot}"]`);
    const stroke = path.current?.querySelectorAll('[data-slot="path-stroke-done"]')[to - 1];
    const ball = part("path-ball");
    const leaving = part("path-ball-leaving");
    if (stroke === undefined || ball === null || ball === undefined) return;
    const { width, height } = stroke.getBoundingClientRect();
    const crosses = leaving !== null && leaving !== undefined;
    const gap = crosses ? 0 : gapBetween(stroke, ball);
    const home = toneStrokePoint(crosses ? before : after, 0).y;
    const strokeShare = width / (width + gap);
    const steps = Array.from({ length: 13 }, (_, step) => {
      const { x, y } = toneStrokePoint(before, step / 12);
      const shift = crosses ? 0 : width + gap;
      return {
        offset: x * strokeShare,
        transform: `translate(${x * width - shift}px, ${(y - home) * height}px)`,
      };
    });
    const riding = crosses
      ? [
          leaving.animate(steps, ride),
          leaving.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], {
            ...ride,
            easing: "linear",
          }),
          ball.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 150,
            delay: ride.delay + ride.duration - 50,
            fill: "backwards",
          }),
        ]
      : [ball.animate([...steps, { offset: 1, transform: "translate(0, 0)" }], ride)];
    if (!isRepeat) {
      riding.push(
        stroke.animate(
          [
            { offset: 0, clipPath: "inset(-200% 100% -200% -7px)" },
            { offset: strokeShare, clipPath: "inset(-200% -7px -200% -7px)" },
            { offset: 1, clipPath: "inset(-200% -7px -200% -7px)" },
          ],
          ride,
        ),
        stroke.animate({ opacity: [0, 0] }, { duration: ride.delay }),
      );
    }
    return () => {
      for (const animation of riding) animation.cancel();
    };
  }, []);

  return path;
}

/** How far the start of the next stroke stands from the end of this one, in CSS px. */
function gapBetween(stroke: Element, ball: Element): number {
  const { left, width } = ball.getBoundingClientRect();
  return left + width / 2 - stroke.getBoundingClientRect().right;
}

const perRow = 3;

/** The ride starts once the ball has landed from the screen before (`leaveWithTune`). */
const ride = {
  duration: 400,
  delay: 260,
  easing: "cubic-bezier(0.645, 0.045, 0.355, 1)",
  fill: "backwards",
} as const satisfies KeyframeAnimationOptions;
