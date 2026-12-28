import type { Dish, OrderChange, ShortOrders, Voice } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { hiddenForFood, hiddenUnderHeadForFood } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { Added, AddToOrder } from "./add-to-order.tsx";
import { changeNote } from "./change-note.ts";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import type { FoodMemoryStore } from "./food-memory.ts";
import { LivingPlate } from "./living-plate.tsx";
import { NewLineBelow } from "./new-line-below.tsx";
import { NotEverything } from "./not-everything.tsx";
import { OrderSlip } from "./order-slip.tsx";
import { SayItScreen } from "./say-it-screen.tsx";
import { wayOnClassName } from "./say-it.tsx";
import { ShowTheVendor } from "./show-the-vendor.tsx";
import { adviceOf, TasteAdvice, TasteLine } from "./taste-line.tsx";
import { canLearn, clipsOf, useDishOrder } from "./use-dish-order.ts";
import { useOrderSound } from "./use-order-sound.ts";
import { useSaying } from "./use-saying.ts";
import { useSpokenLines } from "./use-spoken-lines.ts";
import { useWishNews } from "./use-wish-news.ts";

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
 * end the small line on allergies. At the bottom always Learn to say it and Show the vendor.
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
  const { chosen, lines } = said;
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const sound = useOrderSound({
    audio,
    lines,
    names: said.lineNames,
    opensWith: said.opensWith,
    playbackRate,
  });
  const spoken = useSpokenLines({
    audio,
    urls: clipsOf(lines),
    playbackRate,
    onHeard: sound.heardAll,
  });
  const news = useWishNews(food, slug);
  const newest = sound.unheard.at(-1);
  const newWish = newest === undefined ? undefined : chosen[newest - 1];
  const says = [said.says, ...chosen.map(({ meaning }) => meaning)];
  const settled = useHydrated();
  const saying = useSaying();
  const learn = useRef<HTMLButtonElement>(null);
  const place = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    if (saying.isOpen || place.current === undefined) return;
    window.scrollTo({ top: place.current, behavior: "instant" });
  }, [saying.isOpen]);
  useEffect(() => {
    if (saying.isOpen || place.current === undefined) return;
    place.current = undefined;
    learn.current?.focus({ preventScroll: true });
  }, [saying.isOpen]);

  if (saying.isOpen && canLearn(said))
    return (
      <SayItScreen
        dish={dish}
        said={said}
        voice={voice}
        audio={audio}
        slower={slower}
        playbackRate={playbackRate}
        motion={motion}
        onClose={saying.close}
        vendorStep={saying.vendorStep}
      />
    );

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
            <div className="min-w-0 flex-1 @max-[15rem]:order-last @max-[15rem]:basis-full @max-[15rem]:px-2.5">
              <h1
                tabIndex={-1}
                className={cn(
                  "text-[1.5rem] leading-7 font-medium tracking-[-0.02em] text-balance wrap-anywhere outline-none transition-[translate] duration-200 ease-settle compact:text-[1.375rem] short:text-[1.25rem] motion-reduce:transition-none",
                  chosen.length === 0 && said.isUsual && "@min-[15rem]:translate-y-2.5",
                )}
              >
                {said.name}
              </h1>
              <Added
                meat={said.otherMeat}
                chosen={chosen}
                className="min-h-lh text-ui-md leading-5 font-medium tracking-[-0.01em] max-[389px]:text-ui-sm max-[389px]:leading-5 compact:text-ui-sm compact:leading-5"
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
        <div className="relative mx-auto flex max-w-[390px] gap-2 px-2">
          <div className="absolute inset-x-0 bottom-full z-10">
            <p
              aria-live="polite"
              className="relative bg-background text-center text-ui-md leading-5 text-muted-foreground not-empty:before:absolute not-empty:before:inset-x-0 not-empty:before:bottom-full not-empty:before:h-4 not-empty:before:bg-linear-to-t not-empty:before:from-background not-empty:before:to-transparent"
            >
              {news}
            </p>
            <NewLineBelow
              place={newest}
              says={newest === undefined ? undefined : says[newest]}
              note={newWish && changeNote(slug, newWish.id)}
            />
          </div>
          {canLearn(said) && (
            <button
              ref={learn}
              type="button"
              onClick={() => {
                place.current = window.scrollY;
                sound.stop();
                saying.open();
              }}
              className={cn(wayOnClassName, "bg-primary text-primary-foreground")}
            >
              Learn to say it
            </button>
          )}
          <ShowTheVendor
            said={said}
            voice={voice}
            playback={spoken}
            onOpen={sound.stop}
            isQuiet={canLearn(said)}
          />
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
          isPhone
        />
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

const noChanges: readonly OrderChange[] = [];
