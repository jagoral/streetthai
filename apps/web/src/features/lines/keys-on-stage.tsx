import { useRouteContext } from "@tanstack/react-router";
import type { MouseEvent, ReactNode } from "react";
import { useSlower } from "../../audio/slower-store.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/clip-error.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { Toggle } from "../../components/ui/toggle.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { keepFocus } from "../../stage/stage-keys.ts";
import { edgePillClassName } from "./edge-pill.ts";
import { ShowIcon, SlowerIcon } from "./key-icons.tsx";

export interface KeysOnStageProps {
  /** What a screen reader calls Play. */
  label: string;
  playback: ClipPlayback;
  ride: BallRide;
  /** Whether the line has a clip. Without one there is only "Show". */
  hasClip: boolean;
  onShow: (button: HTMLElement) => void;
  /** What stands behind them, such as Save. */
  children?: ReactNode;
}

/** The keys of a line on a laptop, in one row right under it. Space plays too, which the page gives to `useStageKeys`. */
export function KeysOnStage({
  label,
  playback,
  ride,
  hasClip,
  onShow,
  children,
}: KeysOnStageProps) {
  const { audio, slower } = useRouteContext({ from: "__root__" });
  const isSlower = useSlower(slower);
  return (
    <section aria-label="Player" className="pt-8">
      <div className="flex flex-wrap items-center gap-3.5">
        {hasClip && (
          <>
            <PlayButton playback={playback} label={label} ride={ride} size="stage" />
            <KeyHint>Space</KeyHint>
          </>
        )}
        <button
          type="button"
          data-practice=""
          onClick={({ currentTarget }: MouseEvent<HTMLButtonElement>) => onShow(currentTarget)}
          className={stagePillClassName}
        >
          <ShowIcon className="size-5" />
          Show
        </button>
        {hasClip && (
          <Toggle
            pressed={isSlower}
            onPressedChange={
              slowerThatPlays(slower, {
                audio,
                isSounding: playback.status === "playing",
                play: playback.toggle,
              }).set
            }
            onMouseDown={keepFocus}
            className={cn(
              stagePillClassName,
              "aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary aria-pressed:hover:text-primary-foreground forced-colors:aria-pressed:bg-[Highlight]",
            )}
          >
            <SlowerIcon className="size-5" />
            Slower
          </Toggle>
        )}
        {children}
      </div>
      <ClipError playback={playback} className="pt-2 text-left" />
    </section>
  );
}

export const stagePillClassName = `${edgePillClassName} px-4.5 text-ui-md`;
