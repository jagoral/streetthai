import { KeyCaption } from "../../components/key-caption.tsx";
import { Toggle } from "../../components/ui/toggle.tsx";
import { PlayGlyph } from "../steps/step-player.tsx";

export interface SmallPlayerProps {
  isPlaying: boolean;
  isSlower: boolean;
  onSlowerChange: (isSlower: boolean) => void;
  onPress: () => void;
}

/**
 * Slower and Play beside a question, while the answers stand in the place of the player. On a desktop, whose
 * window may be low, the word stands in the button.
 */
export function SmallPlayer({ isPlaying, isSlower, onSlowerChange, onPress }: SmallPlayerProps) {
  return (
    <span className="relative z-2 flex shrink-0 gap-2 pb-5.5 lg:pb-0">
      <span className="relative flex">
        <Toggle
          aria-label="Slower"
          pressed={isSlower}
          onPressedChange={onSlowerChange}
          className="size-11 rounded-full bg-card p-0 text-card-foreground transition-[scale,background-color,color] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 lg:h-12 lg:w-auto lg:gap-2 lg:pr-4.5 lg:pl-3.5 forced-colors:outline-1 forced-colors:outline-solid aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary aria-pressed:hover:text-primary-foreground"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 6v6l3.5 2" />
          </svg>
          <span className="hidden text-ui-md font-medium lg:inline">Slower</span>
        </Toggle>
        <span className="contents lg:hidden">
          <KeyCaption>Slower</KeyCaption>
        </span>
      </span>
      <button
        type="button"
        data-slot="small-play"
        data-practice=""
        aria-label={isPlaying ? "Stop" : "Play"}
        onClick={onPress}
        className="flex size-11 touch-control items-center justify-center rounded-full bg-card transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 lg:size-12 forced-colors:outline-1 forced-colors:outline-solid"
      >
        <PlayGlyph sounds={isPlaying} className="size-5" />
      </button>
    </span>
  );
}
