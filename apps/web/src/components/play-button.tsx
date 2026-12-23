import type { ClipPlayback } from "../audio/use-clip-playback.ts";
import { cn } from "../lib/utils.ts";
import type { BallRide } from "../ride/use-ball-ride.ts";

export interface PlayButtonProps {
  playback: ClipPlayback;
  label: string;
  /** The ride whose ball this button is. Without one the ball never leaves the button. */
  ride?: BallRide;
  /** The smaller button, for a screen where hearing the clip again is no longer the main action. */
  compact?: boolean;
}

/**
 * The round Play button for one Audio Clip. While the clip plays it shows a stop glyph and
 * `aria-pressed="true"` (its name stays the same), and a second tap stops it. With a `ride` the button
 * is the ball: an empty ring keeps its place until the ball is home. A clip that cannot load says so
 * under the button until the next try.
 */
export function PlayButton({ playback, label, ride, compact = false }: PlayButtonProps) {
  const playing = playback.status === "playing";
  const away = ride?.ballIsOut ?? false;

  return (
    <>
      <button
        ref={ride?.home}
        type="button"
        aria-label={label}
        aria-pressed={playing}
        data-ball={away ? "away" : "home"}
        onClick={playback.toggle}
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100",
          compact ? "size-15" : "size-23",
          away
            ? "text-foreground inset-ring-[2.5px] inset-ring-secondary"
            : "bg-primary text-primary-foreground",
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={compact ? "size-7" : "size-11"}
          fill="currentColor"
        >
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
      </button>
      {playback.status === "failed" && (
        <p role="alert" className="text-center text-ui-sm text-destructive">
          This clip didn't play. Check your connection and try again.
        </p>
      )}
    </>
  );
}
