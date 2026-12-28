import type { Syllable } from "@streetthai/content";
import { lineJoinGap, toneStrokePath } from "@streetthai/ui";
import type { CSSProperties } from "react";
import { LineHyphen, strokeAhead, toneText } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";

export interface LandingWordProps {
  /** The syllables of one word. */
  syllables: readonly Syllable[];
  /** The ball that rides the line, for a word of the line that plays. */
  ride?: BallRide | undefined;
}

/**
 * A word over its tone strokes. Every length is in em, so the HTML of the server is right at every width.
 */
export function LandingWord({ syllables, ride }: LandingWordProps) {
  const filling = ride?.phase === "leaving" || ride?.phase === "riding";
  return (
    <span
      className="flex w-fit font-sound font-semibold whitespace-nowrap"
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
            {joinsNext && <LineHyphen />}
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
              className={cn(filling && strokeAhead)}
            />
            {ride !== undefined && (
              <path
                data-slot="tone-fill"
                vectorEffect="non-scaling-stroke"
                className={cn(!filling && "hidden")}
              />
            )}
          </svg>
        </span>
      ))}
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
