import type { ReactNode, RefObject } from "react";
import { useSlower } from "../../audio/slower-store.ts";
import { Chevron } from "../../components/chevron.tsx";
import { Tick } from "../../components/tick.tsx";
import { cn } from "../../lib/utils.ts";
import { KeyHint, StageSlower } from "../../stage/stage-controls.tsx";
import { keepFocus } from "../../stage/stage-keys.ts";
import { PlayGlyph, pressProps, type StepControls } from "./step-player.tsx";

export interface StepStagePlayerProps extends StepControls {
  /** Play, for a screen that has to put the focus somewhere. */
  main: RefObject<HTMLButtonElement | null>;
  /** What may stand right of Next. The player then takes the whole row, with Slower at its end. */
  beside?: ReactNode;
}

/**
 * The player of a page of steps on a desktop stage: Play and its key, Next and its key, and Slower. Once the
 * step was heard, Next turns dark. Whichever of the two has the focus, Space plays and Enter goes on.
 */
export function StepStagePlayer({
  buttons,
  names,
  isEnd = false,
  onward = "Next",
  ride,
  onMain,
  onNext,
  onPressStart,
  slower,
  main,
  next,
  beside,
}: StepStagePlayerProps) {
  const isSlower = useSlower(slower);
  const press = pressProps(onPressStart);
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
          ride.home.current = button;
        }}
        type="button"
        aria-label={names.main}
        aria-keyshortcuts="Space"
        data-practice=""
        data-stage-keys=""
        onMouseDown={keepFocus}
        {...press}
        onClick={onMain}
        className={cn(
          "relative flex size-21 shrink-0 items-center justify-center rounded-full forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[scale,background-color] duration-260 ease-settle active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100",
          ride.ballIsOut
            ? "text-foreground inset-ring-[2.5px] inset-ring-secondary"
            : "bg-primary text-primary-foreground",
        )}
      >
        <PlayGlyph sounds={buttons.main === "stop"} className="size-8" />
      </button>
      <KeyHint>Space</KeyHint>
      <button
        ref={next}
        type="button"
        aria-label={names.next}
        aria-keyshortcuts="Enter"
        data-practice=""
        data-ready={buttons.isReady}
        data-stage-space=""
        onMouseDown={keepFocus}
        {...press}
        onClick={onNext}
        className={cn(
          "ml-6 flex h-13 shrink-0 items-center gap-1.5 rounded-full pr-5 pl-6.5 text-ui-lead font-medium forced-colors:outline-1 forced-colors:focus-visible:outline-3 transition-[scale,background-color,color] duration-180 ease-settle active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100",
          buttons.isReady ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
        )}
      >
        {isEnd ? "Done" : onward}
        {isEnd ? <Tick className="size-5" /> : <Chevron direction="forward" className="size-4.5" />}
      </button>
      <KeyHint>Enter</KeyHint>
      {beside}
      <div className={cn("shrink-0", beside !== undefined && "ml-auto")}>
        <StageSlower slower={isSlower} onSlowerChange={slower.set} />
      </div>
    </section>
  );
}
