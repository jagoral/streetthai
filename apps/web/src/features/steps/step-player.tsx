import type { ComponentProps, RefObject } from "react";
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
  /** What Next is called while it goes on. */
  onward?: string;
  /** The ball rides from Play and comes home to it. */
  ride: Pick<BallRide, "ballIsOut" | "home">;
  onMain: () => void;
  onNext: () => void;
  /** Hears where a press begins, before it is one. */
  onPressStart?: (() => void) | undefined;
  slower: SlowerStore;
  /** Next, for a screen that has to put the focus somewhere. */
  next?: RefObject<HTMLButtonElement | null>;
}

/**
 * The player of a page of steps on a phone, with the same places as on the page of a phrase: Slower, Play in
 * the middle, and Next. Once the step was heard, Next turns dark and its word grows.
 */
export function StepPlayer({
  buttons,
  names,
  isEnd = false,
  onward = "Next",
  ride,
  onMain,
  onNext,
  onPressStart,
  slower,
  next,
}: StepControls) {
  const isSlower = useSlower(slower);
  const { main, isReady } = buttons;
  const press = pressProps(onPressStart);
  return (
    <section aria-label="Player" className="@container mx-auto max-w-[390px]">
      <div className="flex min-h-23 items-center justify-between px-2 @max-[200px]:flex-wrap @max-[200px]:gap-3 @max-[200px]:pb-8 @min-[320px]:px-6">
        <SlowerToggle slower={isSlower} onSlowerChange={slower.set} />
        <button
          ref={ride.home}
          type="button"
          aria-label={names.main}
          data-practice=""
          {...press}
          onClick={onMain}
          className={cn(
            "screen-act relative size-23 shrink-0 rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[scale,background-color] duration-260 ease-settle touch-control active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100",
            "@max-[200px]:order-first @max-[200px]:mx-[calc(50%-46px)]",
            ride.ballIsOut
              ? "text-foreground inset-ring-[2.5px] inset-ring-secondary"
              : "bg-primary text-primary-foreground",
          )}
        >
          <span className="absolute inset-0 flex items-center justify-center">
            <PlayGlyph sounds={main === "stop"} className="size-8.5" />
          </span>
        </button>
        <div className="relative flex shrink-0">
          <button
            ref={next}
            type="button"
            aria-label={names.next}
            data-practice=""
            data-ready={isReady}
            {...press}
            onClick={onNext}
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[scale,background-color,color] duration-180 ease-settle touch-control active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100 @min-[320px]:size-15",
              isReady ? "bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            {isEnd ? (
              <Tick className="size-6" />
            ) : (
              <Chevron direction="forward" className="size-5.5" />
            )}
          </button>
          <KeyCaption isStrong={isReady}>{isEnd ? "Done" : onward}</KeyCaption>
        </div>
      </div>
    </section>
  );
}

/** Where a press begins, also one with a key, which does not work again while the key is held. */
export function pressProps(
  onPressStart: (() => void) | undefined,
): Pick<ComponentProps<"button">, "onKeyDown" | "onPointerDown"> {
  return {
    onKeyDown: (event) => {
      ignoreHeldKey(event);
      if (!event.repeat) onPressStart?.();
    },
    onPointerDown: onPressStart,
  };
}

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
