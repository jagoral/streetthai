import type { RefObject } from "react";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { KeyHint, StageSlower } from "../../stage/stage-controls.tsx";
import { ignoreHeldKey, keepFocus } from "../../stage/stage-keys.ts";
import { PlayGlyph, awayClassName, faceClassName, buttonNames } from "./build-up-player.tsx";
import type { BuildUpButtons, BuildUpRun } from "./build-up-run.ts";

export interface BuildUpStagePlayerProps {
  buttons: BuildUpButtons;
  isLast: boolean;
  ride: BallRide;
  /** The button that the ball flies home to. */
  home: BuildUpRun["player"];
  onMain: () => void;
  onSide: () => void;
  slower: SlowerStore;
  /** The large button, for a screen that has to put the focus somewhere. */
  main: RefObject<HTMLButtonElement | null>;
}

/**
 * The player of a Build-up on a desktop stage: the large button and the key that presses it, the small one
 * and its key, and Slower. Both buttons keep their elements while they change into each other's work.
 */
export function BuildUpStagePlayer({
  buttons,
  isLast,
  ride,
  home,
  onMain,
  onSide,
  slower,
  main,
}: BuildUpStagePlayerProps) {
  const isSlower = useSlower(slower);
  const names = buttonNames(buttons, isLast);
  const isNext = buttons.main === "next";
  const goesOn = buttons.side === "next";
  const isHome = home === "main";
  const isAway = ride.ballIsOut;
  return (
    <section aria-label="Player" className="flex shrink-0 items-center gap-4">
      <button
        ref={(button) => {
          main.current = button;
          if (isHome) ride.home.current = button;
        }}
        type="button"
        aria-label={names.main}
        aria-keyshortcuts={isNext ? "Enter" : "Space"}
        data-practice=""
        onMouseDown={keepFocus}
        onKeyDown={ignoreHeldKey}
        onClick={onMain}
        className={cn(
          "relative shrink-0 rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[width,height,scale,background-color] duration-260 ease-settle active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100",
          isNext ? "h-17 w-45" : "size-21",
          isAway && isHome && !isNext
            ? "text-foreground inset-ring-[2.5px] inset-ring-secondary"
            : "bg-primary text-primary-foreground",
        )}
      >
        <span className={cn(faceClassName, isNext && awayClassName)}>
          <PlayGlyph sounds={buttons.main === "stop"} className="size-8" />
        </span>
        <span
          aria-hidden="true"
          className={cn(faceClassName, "text-ui-lead-lg font-medium", !isNext && awayClassName)}
        >
          Next
        </span>
      </button>
      <KeyHint>{isNext ? "Enter" : "Space"}</KeyHint>
      <button
        ref={isHome ? undefined : ride.home}
        type="button"
        aria-label={names.side}
        aria-keyshortcuts={goesOn ? "Enter" : "Space"}
        data-practice=""
        onMouseDown={keepFocus}
        onKeyDown={ignoreHeldKey}
        onClick={onSide}
        className={cn(
          "relative ml-6 h-13 shrink-0 rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[width,scale,background-color] duration-260 ease-settle hover:bg-muted active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100",
          goesOn ? "w-25.25" : "w-13",
          isAway && !isHome ? "inset-ring-[2.5px] inset-ring-secondary" : "bg-card",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            faceClassName,
            "gap-1.5 pl-1.5 text-ui-md font-medium",
            !goesOn && awayClassName,
          )}
        >
          Next
          <Chevron direction="forward" className="size-4.5" />
        </span>
        <span className={cn(faceClassName, goesOn && awayClassName)}>
          <PlayGlyph sounds={buttons.side === "stop"} className="size-5" />
        </span>
      </button>
      <KeyHint>{goesOn ? "Enter" : "Space"}</KeyHint>
      <StageSlower slower={isSlower} onSlowerChange={slower.set} />
    </section>
  );
}
