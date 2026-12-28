import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";

export interface WishButtonProps {
  readonly name: string;
  readonly isOn: boolean;
  readonly onPress: () => void;
  readonly className: string;
}

/** A wish that somebody can ask for: a plus, and a tick once it is asked for. */
export function WishButton({ name, isOn, onPress, className }: WishButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      data-practice=""
      onMouseDown={keepFocus}
      onClick={onPress}
      className={cn(
        "flex min-h-11 items-center gap-1.5 rounded-full pr-4 pl-3 text-ui-md font-medium transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 max-[429px]:gap-1 max-[429px]:pr-3 max-[429px]:pl-2.5 motion-reduce:active:scale-100 forced-colors:border forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4.5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={isOn ? "M5 12.5l4.5 4.5L19 7.5" : "M12 5v14M5 12h14"} />
      </svg>
      {name}
    </button>
  );
}
