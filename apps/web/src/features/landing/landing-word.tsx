import type { Syllable } from "@streetthai/content";
import { lineJoinGap, toneStrokePath, toneStrokePoint } from "@streetthai/ui";
import type { CSSProperties } from "react";
import { toneText } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";

export interface LandingWordProps {
  /** The syllables of one word. */
  syllables: readonly Syllable[];
  /** The name under which it glides. */
  name: string;
  /** The ball that rides the line, for a word of the line that plays. */
  ride?: BallRide | undefined;
  /** Whether the ring waits at its start. */
  hasRing?: boolean;
  className?: string;
}

/**
 * A word over its tone strokes. Every length is in em, so the HTML of the server is right at every width,
 * and a glide can scale the word as one piece.
 */
export function LandingWord({
  syllables,
  name,
  ride,
  hasRing = false,
  className,
}: LandingWordProps) {
  const filling = ride?.phase === "leaving" || ride?.phase === "riding";
  return (
    <span
      data-glide={name}
      className={cn("flex w-fit font-sound font-semibold whitespace-nowrap", className)}
      style={{ gap: `${lineJoinGap}em` }}
    >
      {syllables.map(({ tone, soundSpelling, joinsNext }, index) => (
        <span
          key={index}
          data-tone={tone}
          className={cn("relative block", toneText[tone])}
          style={wordBox}
        >
          <span
            data-slot="tone-syllable-text"
            className="relative -top-[0.168em] block leading-[1.3]"
          >
            {soundSpelling}
            {joinsNext && (
              <span
                className="absolute bottom-[0.23em] left-full h-[0.085em] w-[0.194em] -translate-x-1/2 rounded-full bg-muted-foreground"
                style={{ marginLeft: `${lineJoinGap / 2}em` }}
              />
            )}
          </span>
          <svg
            data-slot="tone-stroke"
            viewBox="0 0 1 1"
            preserveAspectRatio="none"
            className={strokeClassName}
            style={strokeBox}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
          >
            <path
              d={toneStrokePath(tone)}
              vectorEffect="non-scaling-stroke"
              className={cn(filling && "opacity-75 dark:opacity-56")}
            />
            {ride !== undefined && (
              <path
                data-slot="tone-fill"
                vectorEffect="non-scaling-stroke"
                className={cn(!filling && "hidden")}
              />
            )}
          </svg>
          {hasRing && index === 0 && (
            <span
              className="absolute left-0 size-[0.7em] -translate-1/2"
              style={{ top: `calc(1.35em + 9px + ${toneStrokePoint(tone, 0).y * strokeHeight}em)` }}
            >
              {ride?.phase === "waiting" && (
                <span className="absolute inset-0 rounded-full border-2 border-muted-foreground opacity-0 motion-safe:animate-ring-pulse" />
              )}
              <span
                data-slot="ring"
                className="absolute inset-0 rounded-full border-[0.118em] border-foreground bg-background"
              />
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

export interface WaitingStrokeProps {
  /** The width of the longer polite word, in em. */
  width: number;
}

/** The pale stroke where the polite word belongs. */
export function WaitingStroke({ width }: WaitingStrokeProps) {
  return (
    <span
      data-leaves=""
      className="relative block text-stroke-locked"
      style={{ ...wordBox, width: `${width}em` }}
    >
      <svg
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        className={strokeClassName}
        style={strokeBox}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
      >
        <path d={toneStrokePath("mid")} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

export interface LandingBallProps {
  ride: BallRide;
}

/** The ball that rides the strokes, in em of the line. */
export function LandingBall({ ride }: LandingBallProps) {
  return (
    <span
      ref={ride.ball}
      data-slot="ball"
      className={cn(
        "pointer-events-none absolute top-0 left-0 size-[0.72em] rounded-full bg-foreground",
        !ride.ballIsOut && "hidden",
        ride.phase === "riding" ? "shadow-[0_0_0_4px_var(--background)]" : "z-10",
      )}
    />
  );
}

const strokeHeight = 1.3;
const strokeClassName = "absolute left-0 w-full overflow-visible";
const strokeBox: CSSProperties = {
  top: "calc(1.35em + 9px)",
  height: `${strokeHeight}em`,
  strokeWidth: "0.29em",
};
const wordBox: CSSProperties = { height: `calc(${1.35 + strokeHeight}em + 9px)` };
