import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { rem } from "./price-sizes.ts";

export interface RunDashesProps {
  /** All sizes are in frame px. */
  width: number;
  stroke: number;
  gap?: number;
  /** Half the width of the ball. */
  ball: number;
  total: number;
  /** How many prices are answered. When all are, the ball rests in the place of the last one. */
  done: number;
  missed?: ReadonlySet<number>;
  /** What stands under the dash of a missed price. */
  labelOf?: ((index: number) => ReactNode) | undefined;
}

/** One run as a line of short straight dashes, one for each price. It is never a tone. */
export function RunDashes({
  width,
  stroke,
  gap = stroke * 0.8,
  ball,
  total,
  done,
  missed = nothingMissed,
  labelOf,
}: RunDashesProps) {
  const isOver = done >= total;
  const place = isOver ? total - 1 : done;
  const each = isOver ? (width - 2 * ball) / Math.max(1, total - 1) : (width + gap) / total;
  const dash = Math.max(0, each - gap - stroke);
  const height = Math.max(2 * ball + 8, stroke);
  const indexes = Array.from({ length: total }, (_, index) => index);
  const edge = ball > 12 ? 4 : 3;

  return (
    <div aria-hidden="true" data-slot="run-dashes" className="shrink-0">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block max-w-full overflow-visible"
        style={{ width: rem(width), height: rem(height) }}
        fill="none"
        strokeLinecap="round"
        strokeWidth={stroke}
      >
        {indexes
          .filter((index) => index !== place)
          .map((index) => (
            <path
              key={index}
              d={`M${index * each + stroke / 2} ${height / 2}h${dash}`}
              className={
                index < done && !missed.has(index) ? "stroke-foreground" : "stroke-stroke-locked"
              }
            />
          ))}
        <circle
          cx={isOver ? width - ball + edge / 2 : place * each + (stroke + dash) / 2}
          cy={height / 2}
          r={ball}
          strokeWidth={edge}
          className={cn(
            "stroke-background",
            isOver && missed.has(place) ? "fill-stroke-locked" : "fill-foreground",
          )}
        />
      </svg>
      {labelOf !== undefined && (
        <div className="relative mt-1 h-6 text-ui-md font-medium">
          {indexes
            .filter((index) => missed.has(index))
            .map((index) => (
              <span
                key={index}
                className={cn(
                  "absolute top-0 whitespace-nowrap",
                  index === total - 1 && "-translate-x-full",
                )}
                style={{ left: `${index === total - 1 ? 100 : ((index * each) / width) * 100}%` }}
              >
                {labelOf(index)}
              </span>
            ))}
        </div>
      )}
    </div>
  );
}

const nothingMissed: ReadonlySet<number> = new Set();
