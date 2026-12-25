import { toneStrokePath } from "@streetthai/ui";
import { useMemo } from "react";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { toneStroke } from "../../stage/tune-strokes.tsx";
import { hiddenForStep } from "./step-mark.tsx";
import { stepTitle } from "./step-words.ts";
import { trailOf, type TrailStep } from "./step-trail.ts";

export interface TrailBarProps {
  steps: readonly TrailStep[];
  step: number;
  /** Whether the clip of the open step was heard, so its stroke has its colour. */
  isHeard: boolean;
  onStep: (step: number) => void;
  /** Whether the app knows which step is open. */
  isSettled?: boolean;
  /** Whether something else has its place for a moment. */
  isAway?: boolean;
  className?: string;
}

/**
 * The steps of a Build-up as one line of strokes, and the ball where the Learner is. The strokes before the
 * open step are buttons that go back to them. The open one stays a button that does nothing, so a step back
 * by keyboard keeps the focus.
 */
export function TrailBar({
  steps,
  step,
  isHeard,
  onStep,
  isSettled = true,
  isAway = false,
  className,
}: TrailBarProps) {
  const trail = useMemo(() => trailOf(steps.map(({ tone }) => tone)), [steps]);
  const { width, height, starts, stroke, links, path, stops } = trail;
  const at = stops[step]?.[isHeard ? "end" : "start"] ?? 0;
  const reach = (width - stroke) / Math.max(1, steps.length - 1);

  return (
    <nav
      aria-label="Steps"
      data-slot="trail"
      data-settled={isSettled}
      inert={isAway}
      className={cn("h-11", hiddenForStep, className)}
      style={{ width }}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${width} ${height}`}
        className="absolute top-1/2 left-0 -translate-y-1/2 overflow-visible"
        style={{ width, height }}
        fill="none"
      >
        {links.map((link, index) => (
          <path key={index} d={link} strokeWidth={1.5} className="stroke-stroke-link" />
        ))}
        {steps.map(({ tone }, index) => (
          <path
            key={index}
            d={toneStrokePath(tone)}
            transform={`translate(${starts[index] ?? 0} 0) scale(${stroke} ${height})`}
            vectorEffect="non-scaling-stroke"
            strokeWidth={4}
            strokeLinecap="round"
            data-on={index < step || (index === step && isHeard)}
            className={cn(
              "transition-[stroke] duration-260 ease-settle motion-reduce:transition-none",
              index < step || (index === step && isHeard)
                ? toneStroke[tone]
                : "stroke-stroke-locked",
            )}
          />
        ))}
      </svg>
      <span
        aria-hidden="true"
        data-slot="trail-ball"
        className="absolute size-3.5 rounded-full border-[1.6px] border-background bg-foreground transition-[offset-distance] duration-260 ease-settle motion-reduce:transition-none"
        style={{
          top: `calc(50% - ${height / 2}px)`,
          left: 0,
          offsetPath: `path("${path}")`,
          offsetDistance: `${at * 100}%`,
          offsetRotate: "0deg",
        }}
      />
      <ol className="absolute inset-0">
        {steps.map(({ meaning }, index) => {
          const name = `Step ${index + 1}, ${stepTitle(meaning)}`;
          const place = { left: (starts[index] ?? 0) + stroke / 2 - reach / 2, width: reach };
          return (
            <li key={index} className="absolute inset-y-0" style={place}>
              {index <= step ? (
                <button
                  type="button"
                  aria-label={name}
                  aria-current={index === step ? "step" : undefined}
                  aria-disabled={index === step}
                  onMouseDown={keepFocus}
                  onClick={() => index < step && onStep(index)}
                  className="size-full rounded-full touch-control aria-disabled:cursor-default"
                />
              ) : (
                <span className="sr-only">{name}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
