import { useRef, type Ref } from "react";
import { cn } from "../../lib/utils.ts";
import { ignoreHeldKey } from "../../stage/stage-keys.ts";

export interface PlayAllButtonProps {
  isOn: boolean;
  onToggle: () => void;
  ref?: Ref<HTMLButtonElement>;
  /** Whether it is not there yet. It keeps its place, so that nothing moves when it fades in. */
  isWaiting?: boolean;
  /** Whether another button stands in for this one. It stays in sight, and nothing can reach it. */
  isAway?: boolean;
  /** The key that presses it, on a screen that has one. */
  shortcut?: string;
  className: string;
}

/**
 * Plays all words of a set one after the other, and becomes Stop meanwhile, in the same place and
 * size. A press on Stop that ends after the last word starts nothing.
 */
export function PlayAllButton({
  isOn,
  onToggle,
  ref,
  isWaiting = false,
  isAway = false,
  shortcut,
  className,
}: PlayAllButtonProps) {
  const pressedOn = useRef<boolean>(undefined);
  return (
    <button
      ref={ref}
      type="button"
      data-practice=""
      inert={isAway}
      aria-keyshortcuts={shortcut}
      onKeyDown={ignoreHeldKey}
      onPointerDown={() => {
        pressedOn.current = isOn;
      }}
      onClick={({ detail }) => {
        const isLate = detail > 0 && pressedOn.current !== isOn;
        if (!isLate) onToggle();
      }}
      className={cn(
        "pointer-events-auto flex items-center justify-center rounded-full bg-primary font-medium whitespace-nowrap text-primary-foreground transition-[scale,opacity] duration-140 ease-settle active:duration-120 touch-control select-none active:scale-97 motion-reduce:active:scale-100 forced-colors:outline-1 forced-colors:outline-solid forced-colors:focus-visible:outline-3",
        isWaiting && "invisible opacity-0",
        isAway && "opacity-40",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="currentColor">
        {isOn ? (
          <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
        ) : (
          <path
            d="M8 6.2v11.6l9.5-5.8z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        )}
      </svg>
      {isOn ? "Stop" : "Play all words"}
    </button>
  );
}
