import { cn } from "../../lib/utils.ts";
import { PlayGlyph } from "../steps/step-player.tsx";

export interface LinePlayProps {
  isPlaying: boolean;
  onPress: () => void;
  /** On a card it is grey, and on the ground it is white. */
  surface: "card" | "ground";
}

/** The round Play beside a line of a talk. While the line sounds it stops it. */
export function LinePlay({ isPlaying, onPress, surface }: LinePlayProps) {
  return (
    <button
      type="button"
      aria-label="Play"
      aria-pressed={isPlaying}
      onClick={onPress}
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-full touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
        isPlaying
          ? "bg-primary text-primary-foreground"
          : surface === "card"
            ? "bg-muted text-foreground"
            : "talk-lift bg-card text-card-foreground",
      )}
    >
      <PlayGlyph sounds={isPlaying} className="size-6" />
    </button>
  );
}
