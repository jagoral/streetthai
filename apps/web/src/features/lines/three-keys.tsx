import { useRouteContext } from "@tanstack/react-router";
import type { MouseEvent, ReactNode } from "react";
import { useSlower } from "../../audio/slower-store.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { PlayButton } from "../../components/play-button.tsx";
import { slowerThatPlays } from "../../components/slower-that-plays.ts";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { ShowIcon, SlowerIcon } from "./key-icons.tsx";

export interface ThreeKeysProps {
  /** What a screen reader calls Play. */
  label: string;
  playback: ClipPlayback;
  ride: BallRide;
  /** Whether the line has a recording. Without one there is only Show. */
  hasClip: boolean;
  onShow: (button: HTMLElement) => void;
  /** Whether they stand in the page under the line, as `useKeysInPage` says. */
  isInPage: boolean;
}

/**
 * The three keys at the thumb: "Slower", Play, and "Show", which holds the Thai out to somebody. Slower stays on for every
 * line until it is tapped again.
 */
export function ThreeKeys({ label, playback, ride, hasClip, onShow, isInPage }: ThreeKeysProps) {
  const { audio, slower } = useRouteContext({ from: "__root__" });
  const isSlower = useSlower(slower);
  return (
    <div
      data-slot="screen-footer"
      className={cn(
        "grid shrink-0 touch-control grid-cols-[1fr_96px_1fr] items-start justify-items-center gap-x-2 px-3",
        isInPage
          ? "-mx-3 py-3.5"
          : "sticky bottom-0 z-20 bg-background pt-1.5 pb-[max(26px,env(safe-area-inset-bottom,0px))] scroll-fade-bottom compact:pb-[max(14px,env(safe-area-inset-bottom,0px))]",
      )}
    >
      {hasClip ? (
        <SideKey
          isOn={isSlower}
          onPress={() =>
            slowerThatPlays(slower, {
              audio,
              isSounding: playback.status === "playing",
              play: playback.toggle,
            }).set(!isSlower)
          }
          drawing={<SlowerIcon className="size-6.5" />}
        >
          Slower
        </SideKey>
      ) : (
        <span />
      )}
      {hasClip ? <PlayButton playback={playback} label={label} ride={ride} /> : <span />}
      <SideKey
        onPress={({ currentTarget }) => onShow(currentTarget)}
        drawing={<ShowIcon className="size-6.5" />}
      >
        Show
      </SideKey>
    </div>
  );
}

/**
 * Whether the keys stand in the page, under the line that they belong to, and scroll with it: for somebody who reads
 * text of 150 percent or more, and in a window so low that they would take half of it.
 */
export function useKeysInPage(): boolean {
  const { height, scale } = useStageWindow();
  return scale >= 1.5 || height * scale < lowWindow;
}

interface SideKeyProps {
  /** Whether it is on, for a key that stays so. */
  isOn?: boolean;
  onPress: (event: MouseEvent<HTMLButtonElement>) => void;
  drawing: ReactNode;
  children: string;
}

function SideKey({ isOn, onPress, drawing, children }: SideKeyProps) {
  return (
    <button
      type="button"
      data-practice=""
      aria-pressed={isOn}
      onClick={onPress}
      className="group flex min-w-14 flex-col items-center gap-1.5 pt-5 text-center text-[min(0.9375rem,24px)]/[1.27] compact:pt-3.5"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-card text-card-foreground inset-ring inset-ring-input transition-[scale,background-color,color] duration-120 ease-settle group-active:scale-96 group-aria-pressed:bg-primary group-aria-pressed:text-primary-foreground motion-reduce:group-active:scale-100 forced-colors:border forced-colors:group-aria-pressed:bg-[Highlight]">
        {drawing}
      </span>
      {children}
    </button>
  );
}

/** In px. */
const lowWindow = 520;
