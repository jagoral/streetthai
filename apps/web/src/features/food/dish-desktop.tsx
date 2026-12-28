import type { Dish, OrderChange, OrderChangeId, ShortOrders, Voice } from "@streetthai/content";
import { Link, linkOptions, useHydrated, useNavigate } from "@tanstack/react-router";
import { cn } from "../../lib/utils.ts";
import { hiddenUnderHeadForFood } from "../../components/device-marks.tsx";
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { Chevron } from "../../components/chevron.tsx";
import { SelectionPill } from "../../components/selection-pill.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useShownInHistory } from "../../lib/shown-in-history.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick, takesFocus, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { ThaiWindow } from "../../stage/thai-window.tsx";
import { livingPlateFiles } from "./pictures/files.ts";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { Added, AddToOrder } from "./add-to-order.tsx";
import { dishGroups, inMenuOrder, kindTitles } from "./dish-groups.ts";
import { dishListName } from "./dish-list-name.ts";
import { DishPlate } from "./dish-plate.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { notEverything } from "./dish-words.ts";
import type { FoodMemoryStore } from "./food-memory.ts";
import { InEveryDish } from "./in-every-dish.tsx";
import { NotEverything } from "./not-everything.tsx";
import { LivingPlate } from "./living-plate.tsx";
import { OrderSlip } from "./order-slip.tsx";
import { adviceOf, TasteAdvice, TasteLine } from "./taste-line.tsx";
import { SayItStage } from "./say-it-stage.tsx";
import { playWith, useStopOnClose } from "./show-the-vendor.tsx";
import { canLearn, clipsOf, useDishOrder, type DishOrder } from "./use-dish-order.ts";
import { useOrderSound, type OrderSound } from "./use-order-sound.ts";
import { useSaying, type Saying } from "./use-saying.ts";
import { useSpokenLines } from "./use-spoken-lines.ts";

export interface DishDesktopProps {
  dishes: readonly Dish[];
  dish: Dish;
  /** What the Learner can ask for after the order. */
  changes?: readonly OrderChange[];
  /** The shortest ways to order it. */
  short?: ShortOrders | undefined;
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  memory: StageMemory;
  /** Keeps the order of each dish, and what the Learner asks for in every one. */
  food: FoodMemoryStore;
  motion?: RideMotion | undefined;
  /** Where the dish was opened. Back leads there, also from the next dish. */
  search?: DishSearch;
  /** Hears that the way back is taken. */
  onBack?: () => void;
}

/**
 * An open dish on a desktop: left the dish on its tablecloth over the other dishes of its kind, right the
 * order. A click on another dish opens it, the arrow keys go through the whole menu, and
 * Escape goes back to the menu, or to the search that found the dish.
 */
export function DishDesktop({
  dishes,
  dish,
  memory,
  food,
  search = {},
  onBack,
  changes = noChanges,
  short,
  voice,
  ...rest
}: DishDesktopProps) {
  const said = useDishOrder({ dish, changes, short }, voice, food);
  const settled = useHydrated();
  const [pressed, setPressed] = useState<PressedWish>();
  const sound = useRef<OrderSound>(null);
  const back = dishWayBack(search);
  const saying = useSaying();
  const isLearning = saying.isOpen && canLearn(said);
  const navigate = useNavigate();
  const { slug, kind } = dish;
  const menu = useMemo(() => inMenuOrder(dishes), [dishes]);
  const place = menu.findIndex((candidate) => candidate.slug === slug);
  const side = useSide(place);
  useEffect(() => void memory.lastOpen.set(dishListName, slug), [memory, slug]);
  const step = useRowSteps(
    menu,
    place,
    (next) => void navigate({ ...linkTo(next, search), replace: true, resetScroll: false }),
  );
  useStageKeys({
    ...(!isLearning && {
      ArrowDown: () => step(1),
      ArrowRight: () => step(1),
      ArrowUp: () => step(-1),
      ArrowLeft: () => step(-1),
    }),
    Escape: () => {
      if (isLearning) return saying.close();
      onBack?.();
      void navigate(back.link);
    },
  });

  return (
    <main className="flex h-dvh bg-background text-foreground">
      <div
        data-kind={kind}
        data-cloth={slug}
        data-settled={settled}
        className={cn(
          "tablecloth flex w-[46%] shrink-0 flex-col px-10 pt-4 pb-8 tall:snug:px-14 tall:pt-6 tall:pb-10 grand:px-22",
          hiddenUnderHeadForFood,
        )}
      >
        <div className="-ml-3 flex min-h-11 shrink-0 items-center gap-2">
          <Link
            {...back.link}
            onClick={(event) => {
              if (isPlainClick(event)) onBack?.();
            }}
            aria-label={`Back to ${back.name}`}
            aria-keyshortcuts={isLearning ? undefined : "Escape"}
            className="flex h-11 items-center gap-2 rounded-full pr-4 pl-3 text-ui-xl outline-[#112d4e] transition-colors duration-120 hover:bg-[#ffffff59] grand:text-ui-xl-wide"
          >
            <Chevron direction="back" className="size-5.5" />
            {back.name}
          </Link>
          {!isLearning && (
            <span className="on-cloth">
              <KeyHint>Esc</KeyHint>
            </span>
          )}
          <ForTheVendor
            key={slug}
            said={said}
            audio={rest.audio}
            slower={rest.slower}
            onOpen={() => sound.current?.stop()}
            onHeard={() => sound.current?.heardAll()}
            step={saying.vendorStep}
          />
        </div>
        <div
          className="grid min-h-0 flex-1 place-items-center [container-type:size]"
          style={sideStyle(side)}
        >
          <LivingPlate
            key={slug}
            dish={dish}
            {...said.plateOf(slug)}
            className={side === 0 ? "dish-plate" : "dish-plate next-plate"}
          />
        </div>
        <div className="pb-4 tall:pb-6">
          <AddToOrder
            changes={said.changes}
            chosen={said.chosen}
            onToggle={(change) => {
              const isOnSlipNow =
                said.chosen.includes(change) && food.get().everywhere.includes(change.id);
              setPressed(isOnSlipNow ? undefined : { slug, id: change.id });
              said.toggle(change.id);
              sound.current?.stop();
            }}
          />
          <InEveryDish
            key={slug}
            dish={dish}
            said={said}
            store={food}
            pressed={pressed?.slug === slug ? pressed.id : undefined}
            onPress={(id) =>
              setPressed(said.chosen.some((change) => change.id === id) ? { slug, id } : undefined)
            }
          />
        </div>
        <SameKind dishes={dishes} dish={dish} plateOf={said.plateOf} search={search} />
      </div>
      <Order
        key={slug}
        dish={dish}
        said={said}
        sound={sound}
        voice={voice}
        food={food}
        saying={saying}
        {...rest}
      />
    </main>
  );
}

/** The wish that was pressed last, on the dish `slug`. */
interface PressedWish {
  readonly slug: string;
  readonly id: OrderChangeId;
}

function linkTo({ slug }: Dish, search: DishSearch) {
  return linkOptions({ to: "/food/$slug", params: { slug }, search });
}

/** From which side the dish at `place` comes: 1 from the right, -1 from the left, 0 when it opened first. */
function useSide(place: number): number {
  const [last, setLast] = useState({ place, side: 0 });
  if (last.place === place) return last.side;
  const side = Math.sign(place - last.place);
  setLast({ place, side });
  return side;
}

interface SideStyle extends CSSProperties {
  "--side": number;
}

function sideStyle(side: number): SideStyle {
  return { "--side": side };
}

interface SameKindProps {
  readonly dishes: readonly Dish[];
  readonly dish: Dish;
  readonly plateOf: DishOrder["plateOf"];
  readonly search: DishSearch;
}

/** The dishes of the same kind, one stop for Tab. The name of a dish stands under it at the pointer and the focus. */
function SameKind({ dishes, dish, plateOf, search }: SameKindProps) {
  const list = useRef<HTMLUListElement>(null);
  const { slug, kind } = dish;
  const group = dishGroups(dishes).find((candidate) => candidate.kind === kind);
  useLayoutEffect(() => {
    if (!takesFocus(document.activeElement, list.current)) return;
    list.current?.querySelector<HTMLElement>("[data-open]")?.focus({ preventScroll: true });
  }, [slug]);
  if (group === undefined) return null;
  const row = [group.star, ...group.others];
  return (
    <ul
      ref={list}
      aria-label={kindTitles[kind]}
      className="relative grid max-w-full shrink-0 auto-cols-fr grid-flow-col self-center"
    >
      <SelectionPill
        current={row.findIndex((candidate) => candidate.slug === slug)}
        count={row.length}
        className="rounded-[1.375rem] bg-[#ffffff8c]"
      />
      {row.map((candidate) => {
        const isOpen = candidate.slug === slug;
        return (
          <li key={candidate.slug} className="relative">
            <Link
              {...linkTo(candidate, search)}
              replace
              resetScroll={false}
              activeProps={{}}
              aria-label={candidate.name}
              aria-current={isOpen ? "true" : undefined}
              aria-keyshortcuts="ArrowLeft ArrowRight"
              tabIndex={isOpen ? 0 : -1}
              data-open={isOpen ? "" : undefined}
              data-stage-keys={isOpen ? "" : undefined}
              data-practice=""
              className="small-dish"
            >
              {candidate.slug in livingPlateFiles ? (
                <LivingPlate dish={candidate} {...plateOf(candidate.slug)} className={smallPlate} />
              ) : (
                <DishPlate dish={candidate} className={smallPlate} isSmall />
              )}
            </Link>
            <span aria-hidden="true" className="small-dish-name">
              {candidate.name}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

interface OrderProps extends Pick<
  DishDesktopProps,
  "dish" | "audio" | "slower" | "voice" | "motion" | "food"
> {
  readonly said: DishOrder;
  /** Lets the buttons on the cloth say a line, or end the one that is said. */
  readonly sound: Ref<OrderSound>;
  readonly saying: Saying;
}

/** The dish in words, and its order on a slip of paper. */
function Order({
  dish,
  said,
  sound: handle,
  audio,
  slower,
  voice,
  motion,
  food,
  saying,
}: OrderProps) {
  const { slug, note } = dish;
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const sound = useOrderSound({
    audio,
    lines: said.lines,
    names: said.lineNames,
    opensWith: said.opensWith,
    playbackRate,
  });
  const isLearning = saying.isOpen && canLearn(said);
  const learn = useRef<HTMLButtonElement>(null);
  const wasLearning = useRef(false);
  useEffect(() => {
    if (wasLearning.current && !isLearning) learn.current?.focus({ preventScroll: true });
    wasLearning.current = isLearning;
  }, [isLearning]);
  useImperativeHandle(handle, () => sound);
  useStageKeys({
    " ": isLearning || said.order.clip === undefined ? undefined : sound.play.toggle,
  });
  return (
    <div
      data-ride-scroller=""
      data-settled={useHydrated()}
      className={cn(
        "dish-words flex min-w-0 flex-1 flex-col overflow-y-auto px-10 pt-[calc(0.5rem+8*var(--air))] pb-[calc(0.625rem+4*var(--air))] tall:snug:px-14 grand:px-20 grand:pt-12",
        hiddenUnderHeadForFood,
      )}
    >
      {isLearning ? (
        <SayItStage
          key={`${voice} ${said.lineNames.join(" ")}`}
          said={said}
          audio={audio}
          slower={slower}
          playbackRate={playbackRate}
          motion={motion}
          onClose={saying.close}
        />
      ) : (
        <>
          <div className="flex shrink-0 flex-wrap items-baseline justify-between gap-x-4">
            <h1 className="text-[2.25rem] leading-10 font-medium tracking-[-0.03em] text-balance wrap-anywhere tall:text-[2.75rem] tall:leading-13 tall:grand:text-[3.25rem] tall:grand:leading-15">
              {said.name}
            </h1>
            <Added
              meat={said.otherMeat}
              className="mr-auto text-ui-lead-lg font-medium max-[1199px]:w-min max-[1199px]:self-center max-[1199px]:text-ui-md max-[1199px]:leading-4.5 grand:text-[2.5rem]"
            />
            <SoundsLink
              name="dish-sounds"
              className="text-ui-sm whitespace-nowrap text-muted-foreground underline underline-offset-4 hover:text-foreground grand:text-ui-md"
            >
              {soundsTitle}
            </SoundsLink>
          </div>
          <p className="pt-[calc(3*var(--air))] text-ui-lead-lg text-pretty grand:text-[1.375rem] grand:leading-8">
            {said.description}
          </p>
          <div className="flex shrink-0 flex-wrap items-baseline gap-x-5 pt-[calc(5*var(--air))] pb-[calc(0.5rem+8*var(--air))]">
            <TasteLine slug={slug} className="text-ui-md grand:text-ui-lead-lg" />
            {note !== undefined && <p className={adviceType}>{note}</p>}
            <TasteAdvice sentences={adviceOf(slug, said)} className={adviceType} />
          </div>
          <OrderSlip
            dish={dish}
            food={food}
            said={said}
            sound={sound}
            voice={voice}
            audio={audio}
            playbackRate={playbackRate}
            slower={slower}
            motion={motion}
            {...(canLearn(said) && {
              learn,
              onLearn: () => {
                sound.stop();
                saying.open();
              },
            })}
          />
          <NotEverything className="mt-auto -mr-6 shrink-0 pt-[calc(0.375rem+4*var(--air))] grand:text-ui-md" />
        </>
      )}
    </div>
  );
}

const adviceType = "text-ui-sm text-pretty text-muted-foreground grand:text-ui-md";
const smallPlate = "w-11 max-w-full snug:w-12.5 roomy:w-15 grand:w-21";
const noChanges: readonly OrderChange[] = [];

interface ForTheVendorProps extends Pick<DishDesktopProps, "audio" | "slower"> {
  readonly said: DishOrder;
  readonly onOpen: () => void;
  /** Hears that every line was said to the end. */
  readonly onHeard: () => void;
  /** The name of its step in the history. */
  readonly step: string;
}

/** Fills the window with the order as the vendor reads it. The description names the usual meat, so it is not beside another. */
function ForTheVendor({
  said: { description, isUsual, says, order, rows, lines, chosen },
  audio,
  slower,
  onOpen,
  onHeard,
  step,
}: ForTheVendorProps) {
  const shown = useShownInHistory(step);
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const playback = useSpokenLines({ audio, urls: clipsOf(lines), playbackRate, onHeard });
  useStopOnClose(shown.open, playback);
  const thai = (lines.length === 1 ? rows : lines).map((row) => row.thai);
  return (
    <ThaiWindow
      {...shown}
      onOpen={onOpen}
      label="In Thai (for the vendor)"
      thai={lines.map((line) => line.thai).join(" ")}
      rows={thai}
      nameLabel="Your order (for you)"
      name={
        chosen.length === 0 ? says : `${says}. ${chosen.map(({ meaning }) => meaning).join(" ")}`
      }
      {...(isUsual && { detail: description })}
      remark={notEverything}
      playback={order.clip && playback}
      {...(chosen.length > 0 && { playLabel: playWith(chosen.length) })}
      note={order.clip?.source === "preview" ? "AI voice" : undefined}
      trigger={
        <button
          type="button"
          className="ml-auto h-11 shrink-0 rounded-full bg-[#fff] px-5 text-ui-md font-medium text-[#112d4e] shadow-[0_2px_6px_rgb(20_30_50/0.18)] outline-[#112d4e] transition-[scale] duration-120 ease-settle active:scale-97 motion-reduce:active:scale-100 forced-colors:border grand:text-ui-lead-lg"
        >
          Show the vendor
        </button>
      }
    />
  );
}
