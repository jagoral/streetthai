import type { Stroke } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint, type Tone } from "@streetthai/ui";
import { useVoiced } from "../../components/device-marks.tsx";
import { RidingBall, type ToneLineStyle } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";

/** How a row of bare strokes is drawn, in px. */
export interface StrokeLook {
  /** The longest one stroke may be. Without it the strokes share the whole width. */
  readonly length?: number;
  /** From the end of a stroke to the start of the next one. It narrows for a long line. */
  readonly gap: number;
  readonly line: number;
  /** The height between the highest and the lowest tone. Without it, it follows the length. */
  readonly high?: number;
  /** The ring that waits at the start, for a line that says it plays only this way. */
  readonly ring?: { readonly width: number; readonly line: number };
}

export interface LineStrokesProps {
  strokes: readonly Stroke[];
  look: StrokeLook;
  /** Grey strokes, for a line that needs the Thailand Pass. */
  locked?: boolean;
  /** The ball that rides these strokes. */
  ride?: BallRide | undefined;
  /** What the line belongs to, by which it travels to the next screen (`tuneOf`). */
  tune?: string | undefined;
}

/** A line as its tone strokes alone, without words, every syllable equally long. */
export function LineStrokes({ strokes, look, locked = false, ride, tune }: LineStrokesProps) {
  const voiced = useVoiced();
  const { length, line, ring } = look;
  const count = strokes.length;
  const width = Math.min(line, Math.max(4, 78 / count));
  const gap = `min(${look.gap}px, ${38 / count}cqi)`;
  const each = `(100cqi - ${width}px - ${count - 1} * ${gap}) / ${count}`;
  const high = look.high === undefined ? `clamp(44px, 1.35 * ${each}, 78px)` : `${look.high}px`;
  const filling = ride?.phase === "leaving" || ride?.phase === "riding";
  const [first] = strokes;
  const style: ToneLineStyle = {
    gap,
    padding: width / 2,
    "--line-high": high,
    "--line-stroke": `${width}px`,
    "--line-flex": length === undefined ? "1 1 0" : `0 1 ${length}px`,
  };

  return (
    <span
      {...voiced}
      aria-hidden="true"
      data-slot="line-strokes"
      data-tune={tune}
      className="@container block w-full"
    >
      <span ref={ride?.phrase} data-ride={ride?.phase} className="relative flex" style={style}>
        {strokes.map(({ tone }, index) => (
          <span
            key={index}
            data-tone={tone}
            className={cn("line-stroke", locked ? "text-stroke-locked" : toneText[tone])}
          >
            <svg data-slot="tone-stroke" viewBox="0 0 1 1" preserveAspectRatio="none">
              <path
                d={toneStrokePath(tone)}
                className={filling ? "opacity-75 dark:opacity-56" : undefined}
              />
              {ride !== undefined && (
                <path data-slot="tone-fill" className={filling ? undefined : "hidden"} />
              )}
            </svg>
            {ring !== undefined && ride !== undefined && index === 0 && first !== undefined && (
              <span
                data-slot="ring"
                className={cn(
                  "absolute left-0 -translate-1/2 rounded-full border-foreground bg-background",
                  ride.ballIsOut && "hidden",
                )}
                style={{
                  top: `${(toneStrokePoint(first.tone, 0).y - 0.04) * 100}%`,
                  width: ring.width,
                  height: ring.width,
                  borderWidth: ring.line,
                }}
              />
            )}
          </span>
        ))}
        {ride !== undefined && <RidingBall ride={ride} size={ball} />}
      </span>
    </span>
  );
}

const ball = { ball: 32, ballEdge: 4 };

const toneText = {
  mid: "text-tone-mid",
  low: "text-tone-low",
  falling: "text-tone-falling",
  high: "text-tone-high",
  rising: "text-tone-rising",
} as const satisfies Record<Tone, string>;
