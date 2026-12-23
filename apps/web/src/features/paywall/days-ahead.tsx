import { THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";

export interface DaysAheadProps {
  daysLeft: number;
  /** Whether to draw the 90 days that extending adds. */
  extended: boolean;
  /** `pale` sets the days left back behind the days that extending adds. */
  leftColor?: "pale" | "ink";
}

/**
 * The days a Thailand Pass still has, one mark for each 10 days: the ball is today, pale marks are the
 * days left and dark marks the days that extending adds. Where nothing is added, the days left can be dark.
 */
export function DaysAhead({ daysLeft, extended, leftColor = "pale" }: DaysAheadProps) {
  const left = Math.ceil(daysLeft / daysPerMark);
  const marks = left + (extended ? THAILAND_PASS_DAYS / daysPerMark : 0);
  const height = Math.ceil(marks / marksPerRow) * rowHeight;

  return (
    <svg
      aria-hidden="true"
      data-slot="days-ahead"
      viewBox={`0 0 312 ${height}`}
      className="w-full max-w-78 overflow-visible"
    >
      {Array.from({ length: marks }, (_, index) => {
        const x = (index % marksPerRow) * markPitch;
        const y = Math.floor(index / marksPerRow) * rowHeight + rowHeight / 2;
        return index === 0 ? (
          <circle key={index} cx={12} cy={y} r={12} className="fill-primary" />
        ) : (
          <path
            key={index}
            data-mark={index < left ? "left" : "added"}
            d={`M${x + 6} ${y}h10`}
            strokeWidth={12}
            strokeLinecap="round"
            className={
              index < left && leftColor === "pale" ? "stroke-stroke-locked" : "stroke-foreground"
            }
          />
        );
      })}
    </svg>
  );
}

const daysPerMark = 10;
const marksPerRow = 11;
const markPitch = 29;
const rowHeight = 28;
