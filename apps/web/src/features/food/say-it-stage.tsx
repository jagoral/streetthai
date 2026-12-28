import { useEffect, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { NotEverything } from "./not-everything.tsx";
import { SayItTabs } from "./say-it-tabs.tsx";
import { SayItKeys, sayItNames, SayItWords, wayOnClassName } from "./say-it.tsx";
import type { DishOrder } from "./use-dish-order.ts";
import { useSayIt } from "./use-say-it.ts";

export interface SayItStageProps {
  readonly said: DishOrder;
  readonly audio: AudioPlayer;
  readonly slower: SlowerStore;
  readonly playbackRate: number;
  readonly motion: RideMotion | undefined;
  readonly onClose: () => void;
}

/** Learning to say an order on a desktop, in the place of the order and beside its plate. Show the vendor stays over the plate. */
export function SayItStage({
  said,
  audio,
  slower,
  playbackRate,
  motion,
  onClose,
}: SayItStageProps) {
  const sayIt = useSayIt({ said, audio, playbackRate, motion });
  const back = useRef<HTMLButtonElement>(null);
  const { width } = useStageWindow();
  const names = sayItNames(said);
  useStageKeys({ " ": sayIt.playback.toggle });
  useEffect(() => {
    if (document.activeElement === document.body) back.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div data-slot="say-it" className="mx-auto flex w-full max-w-[44rem] flex-1 flex-col">
      <div className="-ml-3 flex min-h-13 shrink-0 items-center gap-1">
        <button
          ref={back}
          type="button"
          data-stage-space=""
          onClick={onClose}
          aria-label="Back to your order"
          aria-keyshortcuts="Escape"
          className={iconButtonClassName}
        >
          <Chevron direction="back" className="size-5.5" />
        </button>
        {names.length > 1 && <SayItTabs names={names} at={sayIt.at} onOpen={sayIt.open} />}
      </div>
      <div className="flex flex-1 flex-col justify-center gap-5 py-4">
        <SayItWords
          said={said}
          sayIt={sayIt}
          audio={audio}
          sizes={width >= 1800 ? largeSizes : sizes}
        />
        <div className="sticky bottom-0 z-10 bg-background pb-3 after:absolute after:inset-x-0 after:top-full after:h-[calc(0.625rem+4*var(--air))] after:bg-background">
          <div className="mx-auto w-full max-w-md">
            <SayItKeys
              said={said}
              sayIt={sayIt}
              audio={audio}
              slower={slower}
              playbackRate={playbackRate}
              atTheEnd={
                <button
                  type="button"
                  onClick={onClose}
                  className={cn(wayOnClassName, "bg-primary text-primary-foreground")}
                >
                  Done
                </button>
              }
            />
          </div>
        </div>
      </div>
      <NotEverything className="shrink-0 pt-5 grand:text-ui-md" />
    </div>
  );
}

const sizes = { alone: 48, inOrder: 26 } as const;
const largeSizes = { alone: 68, inOrder: 34 } as const;
