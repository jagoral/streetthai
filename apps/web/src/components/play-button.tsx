import { useId } from "react";
import type { ClipPlayback } from "../audio/use-clip-playback.ts";
import { cn } from "../lib/utils.ts";
import type { BallRide } from "../ride/use-ball-ride.ts";

export type PlayButtonSize = keyof typeof sizes;

export interface PlayButtonProps {
  playback: ClipPlayback;
  label: string;
  /** The ride whose ball this button is. Without one the ball never leaves the button. */
  ride?: Pick<BallRide, "home" | "ballIsOut">;
  /**
   * `compact` is for a screen where hearing the clip again is no longer the main action. `fitted` is
   * `full` that turns compact in an `@container` too narrow for it, as at 200% text. `stage` is the
   * one on a desktop stage, and `small` the one on a slip of paper.
   */
  size?: PlayButtonSize;
  /** Keeps its place and its size but leaves the strongest fill to the next step beside it. */
  quiet?: boolean;
  /** What there is to hear that nobody has heard yet. A small mark stands on the button until then. */
  news?: string | undefined;
}

/**
 * The round Play button for one Audio Clip. While the clip plays it shows a stop glyph and
 * `aria-pressed="true"` (its name stays the same), and a second tap stops it. With a `ride` the button
 * is the ball: an empty ring keeps its place until the ball is home. Put a
 * `ClipError` near it.
 */
export function PlayButton({
  playback,
  label,
  ride,
  size = "full",
  quiet = false,
  news,
}: PlayButtonProps) {
  const playing = playback.status === "playing";
  const away = ride?.ballIsOut ?? false;
  const newsId = useId();

  return (
    <button
      ref={ride?.home}
      type="button"
      aria-label={label}
      aria-describedby={news === undefined ? undefined : newsId}
      aria-pressed={playing}
      data-practice=""
      data-ball={away ? "away" : "home"}
      onClick={playback.toggle}
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full forced-colors:border transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100",
        sizes[size].button,
        away
          ? "text-foreground inset-ring-[2.5px] inset-ring-secondary"
          : quiet
            ? "bg-card text-card-foreground"
            : "bg-primary text-primary-foreground",
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className={sizes[size].icon} fill="currentColor">
        {playing ? (
          <rect x="7" y="7" width="10" height="10" rx="2" />
        ) : (
          <path
            d="M8 5.5v13l10.5-6.5z"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
      </svg>
      {news !== undefined && (
        <>
          <span id={newsId} hidden>
            {news}
          </span>
          {!playing && (
            <span
              aria-hidden="true"
              data-slot="play-news"
              className="added-word absolute top-0 right-0 size-4 rounded-full border-[2.5px] border-card bg-[#d43a2f]"
            />
          )}
        </>
      )}
    </button>
  );
}

export interface ClipErrorProps {
  playback: Pick<ClipPlayback, "status">;
  /** Whether a screen reader says it at once. Without that something else must point at it. */
  isLoud?: boolean;
  className?: string;
}

/** Says that the clip could not load, until the next try. */
export function ClipError({ playback, isLoud = true, className }: ClipErrorProps) {
  if (playback.status !== "failed") return null;
  return (
    <p
      role={isLoud ? "alert" : undefined}
      className={cn("text-center text-ui-sm text-balance text-destructive", className)}
    >
      This clip didn't play. Check your connection and try again.
    </p>
  );
}

const sizes = {
  full: { button: "size-23", icon: "size-11" },
  stage: { button: "size-21 grand:size-25", icon: "size-10 grand:size-12" },
  compact: { button: "size-15", icon: "size-7" },
  small: { button: "size-14", icon: "size-7" },
  fitted: { button: "size-15 @min-[320px]:size-23", icon: "size-7 @min-[320px]:size-11" },
} as const;
