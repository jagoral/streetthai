import { cn } from "../../lib/utils.ts";

export interface SilentHintProps {
  /** Where this one stands. Only the one that has room on this screen shows. */
  place: "under the line" | "under Play";
}

/**
 * Stands while the first sound plays, for a phone that is silent. It moves nothing. On a short screen the
 * line has no room under it, so there the hint stands under Play.
 */
export function SilentHint({ place }: SilentHintProps) {
  const isLow = window.matchMedia("(height < 39rem)").matches;
  if (isLow !== (place === "under Play")) return null;
  return (
    <p
      className={cn(
        "absolute text-ui-sm text-muted-foreground",
        isLow ? "-inset-x-3 top-full pt-1 text-center leading-4" : "inset-x-0 top-15.5",
      )}
    >
      Can't hear it? Check volume or silent mode
    </p>
  );
}
