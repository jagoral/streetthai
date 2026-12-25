import { cn } from "../lib/utils.ts";
import { Toggle } from "./ui/toggle.tsx";

/** The playback speed while Slower is on. */
export const slowerRate = 0.75;

export interface SlowerToggleProps {
  slower: boolean;
  onSlowerChange: (slower: boolean) => void;
  /** Whether the speed always stands under the button, because something else is beside it. */
  speedIsUnder?: boolean;
}

/**
 * The round Slower button beside Play. While it is on it fills with ink and the speed stands beside
 * it, or under it when the `@container` around the player is too narrow.
 */
export function SlowerToggle({ slower, onSlowerChange, speedIsUnder = false }: SlowerToggleProps) {
  return (
    <div className="relative">
      <Toggle
        aria-label="Slower"
        pressed={slower}
        onPressedChange={onSlowerChange}
        className="size-11 rounded-full forced-colors:outline-solid forced-colors:outline-1 forced-colors:focus-visible:outline-3 forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText] bg-card p-0 text-card-foreground transition-[scale,background-color,color] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 @min-[320px]:size-15 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary aria-pressed:hover:text-primary-foreground"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 6v6l3.5 2" />
        </svg>
      </Toggle>
      {slower && (
        <span
          data-slot="speed"
          className={cn(
            "absolute top-full left-0 w-11 pt-0.5 text-center text-ui-sm whitespace-nowrap @min-[320px]:w-15",
            !speedIsUnder &&
              "@min-[360px]:top-1/2 @min-[360px]:left-15 @min-[360px]:w-auto @min-[360px]:-translate-y-1/2 @min-[360px]:pt-0 @min-[360px]:pl-1.5 @min-[375px]:pl-2.5",
          )}
        >
          {slowerRate}x
        </span>
      )}
    </div>
  );
}
