import type { ClipPlayback } from "../audio/use-clip-playback.ts";
import { cn } from "../lib/utils.ts";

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
