import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { Chevron } from "../../components/chevron.tsx";
import { SlowerToggle } from "../../components/slower-toggle.tsx";
import { cn } from "../../lib/utils.ts";
import { ignoreHeldKey } from "../../stage/stage-keys.ts";
import type { BuildUpButtons } from "./build-up-run.ts";
import type { BuildUp } from "./use-build-up.ts";

export interface BuildUpPlayerProps {
  buildUp: BuildUp;
  slower: SlowerStore;
}

/** What the two buttons are called. On the last step Next leaves the Build-up, and says so. */
export function buttonNames({ main, side }: BuildUpButtons, isLast: boolean): ButtonNames {
  const names = { play: "Play", stop: "Stop" } as const;
  const next = isLast ? "Next, to the Scene" : undefined;
  return {
    main: main === "next" ? (next ?? "Next") : names[main],
    side: side === "next" ? (next ?? "Next, without playing") : names[side],
  };
}

export interface ButtonNames {
  readonly main: string;
  readonly side: string;
}

/**
 * The player of a Build-up on a phone. The large button in the middle is Play, Stop or Next and stays the
 * same element, so it keeps the focus and opens from the ball into the pill. Beside it is the white arrow
 * that goes on in silence or, once the step was heard, a small Play.
 */
export function BuildUpPlayer({ buildUp, slower }: BuildUpPlayerProps) {
  const { buttons, run, words, ride, pressMain, pressSide } = buildUp;
  const isSlower = useSlower(slower);
  const isNext = buttons.main === "next";
  const names = buttonNames(buttons, run.step === words.steps.length - 1);
  const isHome = run.player === "main";
  const isAway = ride.ballIsOut;
  return (
    <section aria-label="Player" className="@container mx-auto max-w-[390px]">
      <div className="flex flex-col gap-3 px-2 @min-[320px]:px-6">
        <div className="flex min-h-23 items-center justify-between">
          <SlowerToggle slower={isSlower} onSlowerChange={slower.set} speedIsUnder />
          <button
            ref={isHome ? ride.home : undefined}
            type="button"
            aria-label={names.main}
            data-practice=""
            onKeyDown={ignoreHeldKey}
            onClick={pressMain}
            className={cn(
              "screen-act relative shrink-0 rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[width,height,scale,background-color] duration-260 ease-settle touch-control active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100",
              isNext ? "h-16 w-[calc(100%-112px)] @min-[320px]:w-[calc(100%-144px)]" : "size-23",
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
              Next
            </span>
          </button>
          <button
            ref={isHome ? undefined : ride.home}
            type="button"
            aria-label={names.side}
            data-practice=""
            onKeyDown={ignoreHeldKey}
            onClick={pressSide}
            className={cn(
              "relative size-11 shrink-0 rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100 @min-[320px]:size-15",
              isAway && !isHome ? "inset-ring-[2.5px] inset-ring-secondary" : "bg-card",
            )}
          >
            <span className={cn(faceClassName, buttons.side !== "next" && awayClassName)}>
              <Chevron direction="forward" className="size-5.5" />
            </span>
            <span className={cn(faceClassName, buttons.side === "next" && awayClassName)}>
              <PlayGlyph sounds={buttons.side === "stop"} className="size-5.5" />
            </span>
          </button>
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
