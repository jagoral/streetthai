import { cn } from "../../lib/utils.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { softLift } from "./talk-classes.ts";

export interface LinePlayProps {
  isPlaying: boolean;
  onPress: () => void;
  surface: "card" | "ground";
  /** The id of the line's words, where two of these buttons stand under each other. */
  describedBy?: string | undefined;
}

/** The round Play beside a line of a talk. It shows a square while the line sounds. */
export function LinePlay({ isPlaying, onPress, surface, describedBy }: LinePlayProps) {
  return (
    <button
      type="button"
      aria-label="Play"
      aria-pressed={isPlaying}
      aria-describedby={describedBy}
      onClick={onPress}
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-full touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
        isPlaying
          ? "bg-primary text-primary-foreground"
          : surface === "card"
            ? "bg-muted text-foreground"
            : cn(softLift, "bg-card text-card-foreground"),
      )}
    >
      <PlayGlyph sounds={isPlaying} className="size-6" />
    </button>
  );
}
