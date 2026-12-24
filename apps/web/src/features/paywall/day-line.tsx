import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { rem } from "./stage-parts.tsx";

export interface DayLineProps {
  /** The days the Learner has. */
  days: number;
  /** The days a purchase would add. */
  added?: number;
  /** The width of the line and the height of a mark, in frame px. */
  width: number;
  mark: number;
  /** Lets the ball run along the days once and fill them, then roll back to today. */
  fills?: boolean;
}

/**
 * The days of a Pass on a desktop, one mark for each 10. The ball is today, and an outline until a Pass
 * is there. Filled marks are days the Learner has, outlined marks are days a purchase would add.
 */
export function DayLine({ days, added = 0, width, mark, fills = false }: DayLineProps) {
  const filled = useRef<SVGSVGElement>(null);
  const ball = useRef<SVGGElement>(null);
  const { own, count, radius, height, boxOf } = dayLineLayout({ days, added, width, mark });
  const line = mark >= 30 ? 3 : 2.5;
  const marks = Array.from({ length: count }, (_, index) => ({ index, ...boxOf(index) }));
  const frame = { "aria-hidden": true, viewBox: `0 0 ${width} ${height}` } as const;
  const isOneRow = count <= mostPerRow;

  useLayoutEffect(() => {
    if (!fills || !isOneRow || prefersReducedMotion()) return;
    const start = (100 * radius) / width;
    const animations = [
      filled.current?.animate(
        { clipPath: [`inset(-20% ${100 - start}% -20% 0)`, `inset(-20% ${start}% -20% 0)`] },
        { duration: fillTime, easing: slowFastSlow },
      ),
      ball.current?.animate(
        [
          { transform: "none", easing: slowFastSlow },
          {
            transform: `translateX(${width - 2 * radius}px)`,
            offset: fillTime / (fillTime + rollBackTime),
          },
          { transform: "none" },
        ].map((step) => ({ easing: slowFastSlow, ...step })),
        { duration: fillTime + rollBackTime },
      ),
    ];
    return () => {
      for (const animation of animations) animation?.cancel();
    };
  }, [fills, isOneRow, radius, width]);

  return (
    <div
      data-slot="day-line"
      className="relative w-full shrink-0"
      style={{ maxWidth: rem(width), aspectRatio: `${width} / ${height}` }}
    >
      <svg {...frame} className="absolute inset-0 size-full overflow-visible" fill="none">
        {marks
          .filter(({ index }) => index >= own || fills)
          .map(({ index, x, y, length }) =>
            index === 0 && !fills ? (
              <circle
                key={index}
                data-mark="added"
                cx={radius}
                cy={radius}
                r={radius - line / 2}
                strokeWidth={line}
                className="stroke-input"
              />
            ) : (
              <rect
                key={index}
                data-mark={index >= own ? "added" : undefined}
                x={x + line / 2}
                y={y - mark / 2 + line / 2}
                width={length - line}
                height={mark - line}
                rx={(mark - line) / 2}
                strokeWidth={line}
                className="stroke-input"
              />
            ),
          )}
      </svg>
      {own > 0 && (
        <>
          <svg
            ref={filled}
            {...frame}
            className="absolute inset-0 size-full overflow-visible fill-foreground"
          >
            {marks.slice(0, own).map(({ index, x, y, length }) => (
              <rect
                key={index}
                data-mark="left"
                x={x}
                y={y - mark / 2}
                width={length}
                height={mark}
                rx={Math.min(length, mark) / 2}
              />
            ))}
          </svg>
          <svg {...frame} className="absolute inset-0 size-full overflow-visible">
            <g ref={ball}>
              <circle cx={radius} cy={radius} r={radius + 4} className="fill-background" />
              <circle cx={radius} cy={radius} r={radius} className="fill-primary" />
            </g>
          </svg>
        </>
      )}
    </div>
  );
}

export interface DayLineSpace {
  readonly days: number;
  readonly added: number;
  readonly width: number;
  readonly mark: number;
}

export interface DayMark {
  readonly x: number;
  /** The middle of the mark. */
  readonly y: number;
  readonly length: number;
}

export interface DayLineLayout {
  /** How many marks stand for days the Learner has, the ball included, and how many there are. */
  readonly own: number;
  readonly count: number;
  readonly radius: number;
  readonly height: number;
  boxOf(index: number): DayMark;
}

/** Where each mark stands: 7 to 11 marks fill a row, and every row starts with a short one. */
export function dayLineLayout({ days, added, width, mark }: DayLineSpace): DayLineLayout {
  const own = Math.ceil(days / daysPerMark);
  const count = own + added / daysPerMark;
  const perRow = Math.min(mostPerRow, Math.max(fewestPerRow, count));
  const radius = mark * 0.9;
  const gap = mark >= 30 ? 12 : mark >= 20 ? 10 : 6;
  const length = (width - 2 * radius - (perRow - 1) * gap) / (perRow - 1);
  const rowHeight = mark * 2.1;
  return {
    own,
    count,
    radius,
    height: Math.round((Math.ceil(count / perRow) - 1) * rowHeight + 2 * radius),
    boxOf(index) {
      const place = index % perRow;
      return {
        x: place === 0 ? 0 : 2 * radius + gap + (place - 1) * (length + gap),
        y: Math.floor(index / perRow) * rowHeight + radius,
        length: place === 0 ? 2 * radius : length,
      };
    },
  };
}

const daysPerMark = 10;
const fewestPerRow = 7;
const mostPerRow = 11;
const fillTime = 900;
const rollBackTime = 600;
const slowFastSlow = "cubic-bezier(0.77, 0, 0.175, 1)";
