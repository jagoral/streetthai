import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { Chevron } from "../../components/chevron.tsx";
import { KeyCaption } from "../../components/key-caption.tsx";
import { SlowerToggle } from "../../components/slower-toggle.tsx";
import { cn } from "../../lib/utils.ts";
import { ignoreHeldKey } from "../../stage/stage-keys.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import type { ButtonNames, StepButtons } from "./step-buttons.ts";

/** What the player of a page of steps shows, and what its buttons do, on a phone and on a desktop. */
export interface StepControls {
  buttons: StepButtons;
  names: ButtonNames;
  /** Whether Next ends the page and is called Done. */
  isEnd?: boolean;
  /** What the large button says while it goes on. */
  onward?: string;
  /** The button that the ball rides from and comes home to. */
  home: "main" | "side";
  ride: Pick<BallRide, "ballIsOut" | "home">;
  onMain: () => void;
  onSide: () => void;
  /** Hears where a press begins, before it is one. */
  onPressStart?: (() => void) | undefined;
  slower: SlowerStore;
  /** The word under the arrow while it goes on. Without it the arrow stands alone. */
  onwardCaption?: string;
}

/**
 * The player of a page of steps on a phone. The large button in the middle is Play, Stop or Next and stays the
 * same element, so it keeps the focus and opens from the ball into the pill. Beside it is the white arrow
 * that goes on in silence or, once the clip was heard, a small Play. At the end the arrow is a tick.
 */
export function StepPlayer({
  buttons,
  names,
  isEnd = false,
  onward = "Next",
  home,
  ride,
  onMain,
  onSide,
  onPressStart,
  slower,
  onwardCaption,
}: StepControls) {
  const isSlower = useSlower(slower);
  const isNext = buttons.main === "next";
  const isHome = home === "main";
  const isAway = ride.ballIsOut;
  return (
    <section aria-label="Player" className="@container mx-auto max-w-[390px]">
      <div className="flex flex-col gap-3 px-2 @min-[320px]:px-6">
        <div className="flex min-h-23 items-center justify-between @max-[200px]:flex-wrap @max-[200px]:gap-3">
          <SlowerToggle slower={isSlower} onSlowerChange={slower.set} />
          <button
            ref={isHome ? ride.home : undefined}
            type="button"
            aria-label={names.main}
            data-practice=""
            onKeyDown={(event) => {
              ignoreHeldKey(event);
              if (!event.repeat) onPressStart?.();
            }}
            onPointerDown={onPressStart}
            onClick={onMain}
            className={cn(
              "screen-act relative shrink-0 rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[width,height,scale,background-color] duration-260 ease-settle touch-control active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100",
              "@max-[200px]:order-first",
              isNext
                ? "h-16 w-[calc(100%-112px)] @max-[200px]:w-full @min-[320px]:w-[calc(100%-144px)]"
                : "size-23 @max-[200px]:mx-[calc(50%-46px)]",
              isAway && isHome && !isNext
                ? "text-foreground inset-ring-[2.5px] inset-ring-secondary"
                : "bg-primary text-primary-foreground",
            )}
          >
            <span className={cn(faceClassName, isNext && awayClassName)}>
              <PlayGlyph sounds={buttons.main === "stop"} className="size-8.5" />
            </span>
            <span
              aria-hidden="true"
              className={cn(faceClassName, "text-ui-lead-lg font-medium", !isNext && awayClassName)}
            >
              {isEnd ? "Done" : onward}
            </span>
          </button>
          <div className="relative flex shrink-0">
            <button
              ref={isHome ? undefined : ride.home}
              type="button"
              aria-label={names.side}
              data-practice=""
              onKeyDown={(event) => {
                ignoreHeldKey(event);
                if (!event.repeat) onPressStart?.();
              }}
              onPointerDown={onPressStart}
              onClick={onSide}
              className={cn(
                "relative size-11 shrink-0 rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100 @min-[320px]:size-15",
                isAway && !isHome ? "inset-ring-[2.5px] inset-ring-secondary" : "bg-card",
              )}
            >
              <span className={cn(faceClassName, buttons.side !== "next" && awayClassName)}>
                {isEnd ? (
                  <Tick className="size-6" />
                ) : (
                  <Chevron direction="forward" className="size-5.5" />
                )}
              </span>
              <span className={cn(faceClassName, buttons.side === "next" && awayClassName)}>
                <PlayGlyph sounds={buttons.side === "stop"} className="size-5.5" />
              </span>
            </button>
            {onwardCaption !== undefined && buttons.side === "next" && (
              <KeyCaption>{onwardCaption}</KeyCaption>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** One of the two faces of a button that changes into another. */
export const faceClassName =
  "absolute inset-0 flex items-center justify-center transition-opacity duration-180 ease-settle motion-reduce:transition-none";
/** The face that does not show. */
export const awayClassName = "opacity-0";

export interface PlayGlyphProps {
  sounds: boolean;
  className: string;
}

/** The sign of Play, or of Stop while the clip sounds. */
export function PlayGlyph({ sounds, className }: PlayGlyphProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
      {sounds ? (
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
  );
}

/** The sign of Done. */
export function Tick({ className }: Pick<PlayGlyphProps, "className">) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
