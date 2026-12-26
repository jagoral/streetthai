import type { ReactNode, RefObject } from "react";
import { useSlower } from "../../audio/slower-store.ts";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import { KeyHint, StageSlower } from "../../stage/stage-controls.tsx";
import { ignoreHeldKey, keepFocus } from "../../stage/stage-keys.ts";
import {
  PlayGlyph,
  Tick,
  awayClassName,
  faceClassName,
  type StepControls,
} from "./step-player.tsx";

export interface StepStagePlayerProps extends StepControls {
  /** The large button, for a screen that has to put the focus somewhere. */
  main: RefObject<HTMLButtonElement | null>;
  /** What may stand right of Next. The player then takes the whole row, with Slower at its end. */
  beside?: ReactNode;
}

/**
 * The player of a page of steps on a desktop stage: the large button and the key that presses it, the small one
 * and its key, and Slower. Both buttons keep their elements while they change into each other's work.
 */
export function StepStagePlayer({
  buttons,
  names,
  isEnd = false,
  ride,
  home,
  onMain,
  onSide,
  onPressStart,
  slower,
  main,
  beside,
}: StepStagePlayerProps) {
  const isSlower = useSlower(slower);
  const isNext = buttons.main === "next";
  const goesOn = buttons.side === "next";
  const isHome = home === "main";
  const isAway = ride.ballIsOut;
  return (
    <section
      aria-label="Player"
      className={cn(
        "flex items-center gap-4",
        beside === undefined ? "shrink-0" : "min-w-0 flex-1",
      )}
    >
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
        onKeyDown={(event) => {
          ignoreHeldKey(event);
          if (!event.repeat) onPressStart?.();
        }}
        onPointerDown={onPressStart}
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
          {isEnd ? "Done" : "Next"}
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
        onKeyDown={(event) => {
          ignoreHeldKey(event);
          if (!event.repeat) onPressStart?.();
        }}
        onPointerDown={onPressStart}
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
          {isEnd ? "Done" : "Next"}
          {isEnd ? (
            <Tick className="size-5" />
          ) : (
            <Chevron direction="forward" className="size-4.5" />
          )}
        </span>
        <span className={cn(faceClassName, goesOn && awayClassName)}>
          <PlayGlyph sounds={buttons.side === "stop"} className="size-5" />
        </span>
      </button>
      <KeyHint>{goesOn ? "Enter" : "Space"}</KeyHint>
      {beside}
      <div className={cn("shrink-0", beside !== undefined && "ml-auto")}>
        <StageSlower slower={isSlower} onSlowerChange={slower.set} />
      </div>
    </section>
  );
}
