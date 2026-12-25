import { KeyCaption } from "./key-caption.tsx";
import { Toggle } from "./ui/toggle.tsx";

/** The playback speed while Slower is on. */
export const slowerRate = 0.75;

export interface SlowerToggleProps {
  slower: boolean;
  onSlowerChange: (slower: boolean) => void;
}

/** The round Slower button beside Play, with its name under it. While it is on it fills with ink. */
export function SlowerToggle({ slower, onSlowerChange }: SlowerToggleProps) {
  return (
    <div className="relative flex w-fit min-w-12 justify-center">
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
      <KeyCaption>Slower</KeyCaption>
    </div>
  );
}
