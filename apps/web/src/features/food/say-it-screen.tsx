import type { Dish, Voice } from "@streetthai/content";
import { useEffect, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame, stayingHeaderClassName } from "../../components/screen-frame.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { LivingPlate } from "./living-plate.tsx";
import { NotEverything } from "./not-everything.tsx";
import { SayItTabs } from "./say-it-tabs.tsx";
import { SayItKeys, sayItNames, SayItWords } from "./say-it.tsx";
import { ShowTheVendor } from "./show-the-vendor.tsx";
import { clipsOf, type DishOrder } from "./use-dish-order.ts";
import { useSayIt } from "./use-say-it.ts";
import { useSpokenLines } from "./use-spoken-lines.ts";

export interface SayItScreenProps {
  readonly dish: Dish;
  readonly said: DishOrder;
  readonly voice: Voice;
  readonly audio: AudioPlayer;
  readonly slower: SlowerStore;
  readonly playbackRate: number;
  readonly motion: RideMotion | undefined;
  readonly onClose: () => void;
  /** The name of Show the vendor in the history, over this screen. */
  readonly vendorStep: string;
}

/** Learning to say an order on a phone, a screen over the page of the dish. It ends when the Learner can order, and offers Show the vendor only beside that. */
export function SayItScreen({
  dish,
  said,
  voice,
  audio,
  slower,
  playbackRate,
  motion,
  onClose,
  vendorStep,
}: SayItScreenProps) {
  const sayIt = useSayIt({ said, audio, playbackRate, motion });
  const forVendor = useSpokenLines({ audio, urls: clipsOf(said.lines), playbackRate });
  const back = useRef<HTMLButtonElement>(null);
  const names = sayItNames(said);
  useEffect(() => {
    if (document.activeElement === document.body) back.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [sayIt.at]);
  return (
    <ScreenFrame
      slot="say-it"
      headerClassName={cn(stayingHeaderClassName, "gap-1 pr-0")}
      header={
        <>
          <button
            ref={back}
            type="button"
            onClick={onClose}
            aria-label={`Back to ${said.name}`}
            className={iconButtonClassName}
          >
            <Chevron direction="back" className="size-5.5" />
          </button>
          {names.length > 1 && <SayItTabs names={names} at={sayIt.at} onOpen={sayIt.open} />}
        </>
      }
      footerClassName="z-20 bg-background px-4 pt-2 pb-[max(20px,env(safe-area-inset-bottom,0px))] compact:pb-[max(12px,env(safe-area-inset-bottom,0px))]"
      footer={
        <SayItKeys
          said={said}
          sayIt={sayIt}
          audio={audio}
          slower={slower}
          playbackRate={playbackRate}
          onDone={onClose}
          vendor={
            <ShowTheVendor
              said={said}
              voice={voice}
              playback={forVendor}
              onOpen={sayIt.playback.stop}
              step={vendorStep}
              look="link"
            />
          }
        />
      }
    >
      <div className="flex flex-1 flex-col px-5 pt-3 max-[359px]:px-4 [&_:is(a,button)]:scroll-mb-44">
        {!sayIt.isWhole && (
          <LivingPlate
            dish={dish}
            {...said.plateOf(dish.slug)}
            className="mb-4 w-36 self-center compact:hidden"
          />
        )}
        <SayItWords said={said} sayIt={sayIt} audio={audio} sizes={sizes} isPhone />
        <NotEverything className="mt-auto pt-6 pb-2" />
      </div>
    </ScreenFrame>
  );
}

const sizes = { alone: 36, inOrder: 25 } as const;
