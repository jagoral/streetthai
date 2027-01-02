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
import { useWayBack } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { AddToOrder } from "./add-to-order.tsx";
import { changeNote } from "./change-note.ts";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import type { FoodMemoryStore } from "./food-memory.ts";
import { foodToday, type FoodPlace } from "./food-place.ts";
import { useHowItStays } from "./how-it-stays.ts";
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
  /** Keeps the order of each dish. */
  food: FoodMemoryStore;
  /** Where the dish was opened. Back leads there. */
  search?: DishSearch;
  /** Where the menu is that Back leads to when the dish was opened there. */
  place?: FoodPlace | undefined;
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
  place = foodToday,
  onBack,
}: DishScreenProps) {
  const { slug, kind, note } = dish;
  const back = useWayBack(dishWayBack(search, place.menu));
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
  const stays = useHowItStays(said, food, slug);
  const newest = sound.unheard.at(-1);
  const notes = chosen.flatMap(({ id }) => changeNote(slug, id) ?? []);
  const settled = useHydrated();
  const saying = useSaying();
  const learn = useRef<HTMLButtonElement>(null);
  const leftAt = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    if (saying.isOpen || leftAt.current === undefined) return;
    window.scrollTo({ top: leftAt.current, behavior: "instant" });
  }, [saying.isOpen]);
  useEffect(() => {
    if (saying.isOpen || leftAt.current === undefined) return;
    leftAt.current = undefined;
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
      className={cn(place.showsOrderFirst === true && "says-order-first")}
      headerClassName="dish-cloth contents"
      header={
        <>
          <div className="sticky top-[calc(env(safe-area-inset-top,0px)+0.375rem)] z-20 h-0">
            <Link
              {...back.link}
              onClick={(event) => {
                if (isPlainClick(event)) onBack?.();
              }}
              aria-label={`Back to ${back.name}`}
              className={cn(
                iconButtonClassName,
                "ml-1 bg-[#fffffff2] text-[#112d4e] shadow-[0_2px_6px_rgb(20_30_50/0.18)] outline-[#112d4e]",
              )}
            >
              <Chevron direction="back" className="size-5.5" />
            </Link>
          </div>
          <div
            data-kind={kind}
            data-cloth={slug}
            data-settled={settled}
            className={cn(
              "tablecloth @container flex flex-col items-center rounded-b-4xl pt-2 pb-3 compact:pt-1.5 short:pb-2",
              hiddenUnderHeadForFood,
            )}
          >
            <div className="flex min-h-11 w-full items-center pr-2.5 pl-14">
              <div className="min-w-0 flex-1">
                <h1
                  tabIndex={-1}
                  className="text-[1.5rem] leading-7 font-medium tracking-[-0.02em] text-balance wrap-anywhere outline-none compact:text-[1.375rem] short:text-[1.25rem]"
                >
                  {said.name}
                </h1>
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
        </>
      }
      footerClassName="z-20 bg-background before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-background before:to-transparent pt-2 pb-[max(20px,env(safe-area-inset-bottom,0px))] compact:pb-[max(12px,env(safe-area-inset-bottom,0px))] short:pt-1.5 short:pb-[max(8px,env(safe-area-inset-bottom,0px))]"
      footer={
        <div className="relative mx-auto flex max-w-[390px] gap-2 px-2">
          <div className="absolute inset-x-0 bottom-full z-10">
            <NewLineBelow
              place={newest}
              says={newest === undefined ? undefined : said.meanings[newest]}
            />
          </div>
          {canLearn(said) && (
            <button
              ref={learn}
              type="button"
              onClick={() => {
                leftAt.current = window.scrollY;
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
            look={canLearn(said) ? "quiet" : "main"}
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
        <div className="-mx-2">
          {notes.map((one) => (
            <p
              key={one}
              data-slot="change-note"
              className="added-word mb-3 rounded-2xl bg-card px-3.5 py-2.5 text-ui-md text-pretty text-card-foreground max-[359px]:mb-2 max-[359px]:py-2"
            >
              {one}
            </p>
          ))}
        </div>
        <p data-slot="dish-description" className="pb-3 text-ui-md text-pretty">
          {said.description}
        </p>
        <OrderSlip
          slug={slug}
          said={said}
          sound={sound}
          voice={voice}
          audio={audio}
          playbackRate={playbackRate}
          slower={slower}
          motion={motion}
          stays={stays}
          isPhone
        />
        <div className="flex flex-col gap-1 pt-3">
          <TasteLine slug={slug} className="text-ui-md" />
          {note !== undefined && <p className="text-ui-md text-pretty">{note}</p>}
          <TasteAdvice sentences={adviceOf(slug, said)} className="text-ui-md" />
        </div>
        <NotEverything className="border-t border-border pt-4 pb-6" />
      </div>
    </ScreenFrame>
  );
}

const noChanges: readonly OrderChange[] = [];
