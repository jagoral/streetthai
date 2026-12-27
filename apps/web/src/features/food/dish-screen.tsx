import type { Dish, OrderChange, ShortOrders, Voice } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { hiddenForFood, hiddenUnderHeadForFood } from "../../components/device-marks.tsx";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { Added, AddToOrder } from "./add-to-order.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import type { FoodMemoryStore } from "./food-memory.ts";
import { LivingPlate } from "./living-plate.tsx";
import { LongerWay, LongerWayButton } from "./longer-way.tsx";
import { NewLineBelow } from "./new-line-below.tsx";
import { NotEverything } from "./not-everything.tsx";
import { OrderSlip } from "./order-slip.tsx";
import { ShowTheVendor } from "./show-the-vendor.tsx";
import { adviceOf, TasteAdvice, TasteLine } from "./taste-line.tsx";
import { clipsOf, useDishOrder } from "./use-dish-order.ts";
import { useEndedWish } from "./use-ended-wish.ts";
import { useFromMemory } from "./use-from-memory.ts";
import { useOrderSound } from "./use-order-sound.ts";
import { useSpokenLines } from "./use-spoken-lines.ts";

export interface DishScreenProps {
  dish: Dish;
  /** What the Learner can ask for after the order. */
  changes?: readonly OrderChange[];
  /** The shortest ways to order it. */
  short?: ShortOrders | undefined;
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  motion?: RideMotion | undefined;
  /** Keeps the order of each dish, and what the Learner asks for in every one. */
  food: FoodMemoryStore;
  /** Where the dish was opened. Back leads there. */
  search?: DishSearch;
  /** Hears that Back leads away. */
  onBack?: () => void;
}

/**
 * The dish page on a phone, a pushed screen. The plate shows the order, and the buttons under it add what somebody
 * asks for. Right below stands the order on a slip of paper, which says it, then what the dish is like, and at the
 * end the small line on allergies. At the bottom always Show the vendor, the main button.
 */
export function DishScreen({
  dish,
  changes = noChanges,
  short,
  audio,
  slower,
  voice,
  motion,
  food,
  search = {},
  onBack,
}: DishScreenProps) {
  const { slug, kind, note } = dish;
  const back = dishWayBack(search);
  const said = useDishOrder({ dish, changes, short }, voice, food);
  const { chosen, lines, longer, isUsual } = said;
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const sound = useOrderSound({
    audio,
    lines,
    names: said.lineNames,
    opensWith: said.opensWith,
    playbackRate,
    motion,
  });
  const memory = useFromMemory(said.lineNames, sound);
  const spoken = useSpokenLines({
    audio,
    urls: clipsOf(lines),
    playbackRate,
    onHeard: sound.heardAll,
  });
  const news = useEndedWish(food, slug);
  const newest = news === undefined ? sound.unheard.at(-1) : undefined;
  const says = [said.says, ...chosen.map(({ meaning }) => meaning)];
  const settled = useHydrated();
  const [isLonger, setIsLonger] = useState(false);
  if (isLonger && !isUsual) setIsLonger(false);

  return (
    <ScreenFrame
      slot="dish-page"
      headerClassName="dish-cloth block pr-0 pl-0"
      header={
        <div
          data-kind={kind}
          data-cloth={slug}
          data-settled={settled}
          className={cn(
            "tablecloth @container flex flex-col items-center rounded-b-4xl pt-2 pb-3 compact:pt-1.5 short:pb-2",
            hiddenUnderHeadForFood,
          )}
        >
          <div className="flex w-full flex-wrap items-center gap-y-1 pr-2.5 pl-1">
            <Link
              {...back.link}
              onClick={(event) => {
                if (isPlainClick(event)) onBack?.();
              }}
              aria-label={`Back to ${back.name}`}
              className={cn(iconButtonClassName, "text-[#112d4e] outline-[#112d4e]")}
            >
              <Chevron direction="back" className="size-5.5" />
            </Link>
            <div className="min-w-0 flex-1 @max-[18rem]:order-last @max-[18rem]:basis-full @max-[18rem]:px-2.5">
              <h1
                tabIndex={-1}
                className={cn(
                  "text-[1.5rem] leading-7 font-medium tracking-[-0.02em] text-balance wrap-anywhere outline-none transition-[translate] duration-200 ease-settle compact:text-[1.375rem] short:text-[1.25rem] motion-reduce:transition-none",
                  chosen.length === 0 && said.isUsual && "@min-[18rem]:translate-y-2.5",
                )}
              >
                {said.name}
              </h1>
              <Added
                meat={said.otherMeat}
                chosen={chosen}
                className="min-h-5 text-ui-md leading-5 font-medium compact:text-ui-sm compact:leading-5 compact:tracking-[-0.01em]"
              />
            </div>
          </div>
          <LivingPlate dish={dish} {...said.plateOf(slug)} className="dish-plate-phone" />
          <div className="[&_button]:scroll-mb-36">
            <AddToOrder
              changes={said.changes}
              chosen={chosen}
              onToggle={(change) => {
                said.toggle(change.id);
                sound.stop();
              }}
            />
          </div>
        </div>
      }
      footerClassName="z-20 bg-background before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-background before:to-transparent pt-2 pb-[max(20px,env(safe-area-inset-bottom,0px))] compact:pb-[max(12px,env(safe-area-inset-bottom,0px))] short:pt-1.5 short:pb-[max(8px,env(safe-area-inset-bottom,0px))]"
      footer={
        <div className="relative mx-auto flex max-w-[390px] px-2">
          <NewLineBelow place={newest} says={newest === undefined ? undefined : says[newest]} />
          <p
            aria-live="polite"
            className="absolute inset-x-0 bottom-full z-10 bg-background pt-2 pb-3 text-center text-ui-md not-empty:before:absolute not-empty:before:inset-x-0 not-empty:before:bottom-full not-empty:before:h-4 not-empty:before:bg-linear-to-t not-empty:before:from-background not-empty:before:to-transparent empty:py-0"
          >
            {news}
          </p>
          <ShowTheVendor said={said} voice={voice} playback={spoken} onOpen={sound.stop} />
        </div>
      }
    >
      <div
        data-settled={settled}
        className={cn(
          "dish-body flex flex-1 flex-col [&_:is(a,button,input)]:scroll-mb-36 px-6 pt-3 max-[359px]:px-4 compact:pt-2",
          hiddenForFood,
        )}
      >
        <p data-slot="dish-description" className="pb-3 text-ui-md text-pretty">
          {said.description}
        </p>
        <OrderSlip
          dish={dish}
          said={said}
          sound={sound}
          voice={voice}
          audio={audio}
          playbackRate={playbackRate}
          slower={slower}
          motion={motion}
          food={food}
          memory={memory}
          isPhone
        />
        <div className="mt-2 flex flex-wrap items-center gap-x-4">
          {longer !== undefined && (
            <LongerWayButton
              isOpen={isLonger}
              isThere={isUsual}
              onPress={() => setIsLonger((last) => !last)}
              className="min-h-11"
            />
          )}
          {said.order.clip !== undefined && (
            <button
              type="button"
              data-slot="from-memory"
              onClick={() => {
                setIsLonger(false);
                memory.toggle();
                if (!memory.isAsking) showWhatToDo();
              }}
              className="ml-auto min-h-11 text-ui-md text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              {memory.isAsking ? "Show the words" : "Say it from memory"}
            </button>
          )}
        </div>
        {isLonger && longer !== undefined && (
          <LongerWay
            slug={slug}
            longer={longer}
            audio={audio}
            playbackRate={playbackRate}
            onSound={sound.stop}
            isOneRow={false}
            className="added-word pb-3"
          />
        )}
        <div className="flex flex-col gap-1 pt-3">
          <TasteLine slug={slug} className="text-ui-md" />
          {note !== undefined && <p className="text-ui-md text-pretty">{note}</p>}
          <TasteAdvice sentences={adviceOf(slug, said)} className="text-ui-md" />
        </div>
        <SoundsLink
          name="dish-sounds"
          className="my-1 flex min-h-11 items-center self-start text-ui-md font-medium underline underline-offset-4"
        >
          {soundsTitle}
        </SoundsLink>
        <NotEverything className="border-t border-border pt-4 pb-6" />
      </div>
    </ScreenFrame>
  );
}

/** The head of the slip says what to do. A long order may have pushed it out of sight. */
function showWhatToDo(): void {
  document
    .querySelector('[data-slot="order-head"]')
    ?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "instant" : "smooth" });
}

const noChanges: readonly OrderChange[] = [];
