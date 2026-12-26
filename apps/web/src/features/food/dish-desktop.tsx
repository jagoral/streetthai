import { voices, type Dish, type OrderChange, type Voice } from "@streetthai/content";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { useVoiced } from "../../components/device-marks.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { SelectionPill } from "../../components/selection-pill.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useShownInHistory } from "../../lib/shown-in-history.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { isPlainClick, takesFocus, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint, StageChoice, StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import { ThaiWindow, thaiRowSize } from "../../stage/thai-window.tsx";
import { StageClipError } from "../phrases/phrase-stage.tsx";
import { dishGroups, inMenuOrder, kindTitles } from "./dish-groups.ts";
import { dishListName } from "./dish-list-name.ts";
import { DishPlate } from "./dish-plate.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { notEverything, whatTheLinesAre } from "./dish-words.ts";
import { orderParts } from "./order-parts.ts";
import { OrderWords } from "./order-words.tsx";
import { OrderChanges, SaidAfter } from "./order-changes.tsx";
import { adviceFor, TasteAdvice, TasteLine } from "./taste-line.tsx";
import { Caution } from "./taste-marks.tsx";
import { playWith } from "./show-the-vendor.tsx";
import { useDishOrder, type DishOrder } from "./use-dish-order.ts";
import { useSpokenLines } from "./use-spoken-lines.ts";
import { WhoSaysWhich } from "./who-says-which.tsx";

export interface DishDesktopProps {
  dishes: readonly Dish[];
  dish: Dish;
  /** What the Learner can ask for after the order. */
  changes?: readonly OrderChange[];
  audio: AudioPlayer;
  slower: SlowerStore;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  memory: StageMemory;
  motion?: RideMotion | undefined;
  /** Where the dish was opened. Back leads there, also from the next dish. */
  search?: DishSearch;
  /** Hears that the way back is taken. */
  onBack?: () => void;
}

/**
 * An open dish on a desktop: left the dish on its tablecloth over the other dishes of its kind, right the
 * order. A click on another dish opens it and plays it, the arrow keys go through the whole menu silently, and
 * Escape goes back to the menu, or to the search that found the dish.
 */
export function DishDesktop({
  dishes,
  dish,
  memory,
  search = {},
  onBack,
  ...order
}: DishDesktopProps) {
  const back = dishWayBack(search);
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
    ArrowDown: () => step(1),
    ArrowRight: () => step(1),
    ArrowUp: () => step(-1),
    ArrowLeft: () => step(-1),
    Escape: () => {
      onBack?.();
      void navigate(back.link);
    },
  });

  return (
    <main className="flex h-dvh bg-background text-foreground">
      <div
        data-kind={kind}
        data-cloth={slug}
        className="tablecloth flex w-[46%] shrink-0 flex-col px-10 pt-4 pb-5 snug:px-14 tall:pt-6 tall:pb-7.5 grand:px-22"
      >
        <div className="-ml-3 flex min-h-11 shrink-0 items-center gap-2">
          <Link
            {...back.link}
            onClick={(event) => {
              if (isPlainClick(event)) onBack?.();
            }}
            aria-label={`Back to ${back.name}`}
            aria-keyshortcuts="Escape"
            className="flex h-11 items-center gap-2 rounded-full pr-4 pl-3 text-ui-xl outline-[#112d4e] transition-colors duration-120 hover:bg-[#ffffff59] grand:text-ui-xl-wide"
          >
            <Chevron direction="back" className="size-5.5" />
            {back.name}
          </Link>
          <span className="on-cloth">
            <KeyHint>Esc</KeyHint>
          </span>
        </div>
        <div className="grid min-h-0 flex-1 place-items-center py-3" style={sideStyle(side)}>
          <DishPlate
            key={slug}
            dish={dish}
            className={side === 0 ? "dish-plate" : "dish-plate next-plate"}
          />
        </div>
        <SameKind dishes={dishes} dish={dish} search={search} memory={memory} />
      </div>
      <Order key={slug} dish={dish} memory={memory} {...order} />
    </main>
  );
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
  readonly search: DishSearch;
  readonly memory: StageMemory;
}

/** The dishes of the same kind, one stop for Tab. The name of a dish stands over it under the pointer and the focus. */
function SameKind({ dishes, dish, search, memory }: SameKindProps) {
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
              onClick={(event) => {
                if (isPlainClick(event) && !isOpen) memory.playNext(candidate.slug);
              }}
              className="small-dish"
            >
              <DishPlate
                dish={candidate}
                className="w-11 max-w-full snug:w-12.5 roomy:w-15 grand:w-21"
                isSmall
              />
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

type OrderProps = Omit<DishDesktopProps, "dishes" | "search" | "onBack">;

/** What the learner says, as large as the window allows, the same in Thai for the vendor, and Play. */
function Order({
  dish,
  changes = noChanges,
  audio,
  slower,
  voice,
  onVoiceChange,
  memory,
  motion,
}: OrderProps) {
  const window = useStageWindow();
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const said = useDishOrder(dish, changes, voice);
  const { order, after } = said;
  const change = said.chosen.at(-1);
  const sentence = after.at(-1) ?? order;
  const url = sentence.clip?.url;
  const [startUrl, setStartUrl] = useState(() => (memory.takePlay(dish.slug) ? url : undefined));
  const playback = useClipPlayback({
    audio,
    url,
    autoPlay: url !== undefined && url === startUrl,
    playbackRate,
  });
  const spokenLines = useSpokenLines({ audio, urls: said.urls, playbackRate });
  const ride = useBallRide({ playback, line: sentence, motion, carry: audio });
  useStageKeys({ " ": url === undefined ? undefined : playback.toggle });
  const note = sentence.clip?.source === "preview" ? "AI voice" : undefined;
  const advice = adviceFor(dish.slug);
  const hasMore = changes.length > 0 || advice.length > 0;

  return (
    <div
      data-ride-scroller=""
      className="flex min-w-0 flex-1 flex-col overflow-y-auto px-10 pt-3 pb-3 snug:px-14 tall:pt-8 tall:pb-6 grand:px-20 grand:pt-12"
    >
      <h1 className="text-[2.25rem] leading-9 font-medium tracking-[-0.03em] text-balance wrap-anywhere tall:text-[3.75rem] tall:leading-16 grand:text-[5.5rem] grand:leading-23">
        {dish.name}
      </h1>
      <div className="flex flex-wrap gap-x-5 pt-1 text-ui-lead-lg tall:block tall:pt-2 tall:text-[1.3125rem] tall:leading-7.25 grand:text-[1.6875rem] grand:leading-9">
        <p className="text-pretty">{dish.description}</p>
        <TasteLine slug={dish.slug} className="tall:pt-1.5" />
      </div>
      {dish.note !== undefined && (
        <p className="pt-2 text-ui-md text-pretty grand:text-[1.1875rem] grand:leading-6.75">
          {dish.note}
        </p>
      )}
      <Caution className="pt-1 text-ui-md text-pretty tall:pt-3 grand:text-[1.1875rem] grand:leading-6.75">
        {notEverything}
      </Caution>
      <div className="flex flex-1 shrink-0 flex-col justify-center py-0.5 tall:py-3">
        <div className="flex flex-wrap justify-between gap-x-4 text-ui-sm text-muted-foreground tall:pb-2 grand:text-ui-md">
          {change === undefined ? (
            <p>{whatTheLinesAre}</p>
          ) : (
            <SaidAfter first={[order, ...after.slice(0, -1)]} change={change} />
          )}
          {note !== undefined && <p>{note}</p>}
        </div>
        <OrderWords
          sentence={sentence}
          isOneRow={after.length > 0}
          largest={
            largestWord(window) - (hasMore ? moreHeight : 0) - (after.length > 1 ? longFirst : 0)
          }
          ride={url === undefined ? undefined : ride}
        />
        {hasMore && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1.5 tall:gap-y-2 tall:pt-3">
            <OrderChanges
              changes={changes}
              chosen={said.chosen}
              onToggle={(id) => {
                setStartUrl(undefined);
                said.toggle(id);
              }}
            />
            <TasteAdvice
              sentences={advice}
              className="min-w-0 flex-1 basis-64 text-ui-md grand:text-ui-lead-lg"
            />
          </div>
        )}
      </div>
      <ForTheVendor
        dish={dish}
        said={said}
        playback={after.length === 0 ? playback : spokenLines}
        note={note}
      />
      <div className="flex shrink-0 flex-wrap items-center gap-4 pt-2.5 max-snug:gap-2 max-roomy:[&_kbd]:hidden tall:pt-4.5">
        <StagePlayer
          play={
            url !== undefined && (
              <PlayButton
                playback={playback}
                label={`Play: ${dish.name}`}
                ride={ride}
                size="stage"
              />
            )
          }
        >
          <StageSlower slower={playbackRate !== 1} onSlowerChange={slower.set} />
        </StagePlayer>
        <div className="-mr-2 ml-auto flex items-center gap-2.5">
          <WhoSaysWhich className="w-36 text-right text-ui-sm text-balance text-muted-foreground max-[1279px]:hidden grand:w-44 grand:text-ui-md" />
          <StageChoice
            label={politeLabel}
            options={voices.map((value) => ({ value, text: dish.sentences[value].particle }))}
            chosen={voice}
            onChoose={(next) => {
              setStartUrl(undefined);
              onVoiceChange(next);
            }}
            sound
          />
        </div>
      </div>
      <StageClipError playback={playback} />
    </div>
  );
}

const politeLabel = "Polite word";
const noChanges: readonly OrderChange[] = [];
/** How much smaller the words are, in frame px, where changes or advice stand under them. */
const moreHeight = 14;
/** How much smaller they are, in frame px, where the order and a change before them stand over them. */
const longFirst = 4;
/** Under this height, in frame px, the words are smaller by `lowHeight`, so that Play stays in sight. */
const lowWindow = 780;
const lowHeight = 5;

function largestWord({ width, height }: StageWindow): number {
  if (width >= 1800 && height >= 900) return 88;
  const low = height < lowWindow ? lowHeight : 0;
  return Math.min(66, Math.round(height * 0.069) - low, Math.round(width * 0.042));
}

/** The size of the Thai beside "Show the vendor", in frame px, in one row where the window allows it. */
function vendorSize(thai: string, { width, height }: StageWindow): number {
  const [order, side] = [(width - railWidth) * 0.54, width >= 1800 ? 80 : width >= 1200 ? 56 : 40];
  const largest = height < 800 ? 24 : width >= 1800 ? 48 : 32;
  return Math.max(20, Math.min(largest, thaiRowSize(thai, order - 2 * side - 220)));
}

const railWidth = 96;

interface ForTheVendorProps {
  readonly dish: Dish;
  readonly said: DishOrder;
  readonly playback: ClipPlayback;
  readonly note: string | undefined;
}

/** The order as the vendor reads it. The whole card fills the window with it. */
function ForTheVendor({ dish, said: { order, after, chosen }, playback, note }: ForTheVendorProps) {
  const voiced = useVoiced();
  const shown = useShownInHistory("vendor");
  const window = useStageWindow();
  const lines = [order.thai, ...after.map(({ thai }) => thai)];
  const together = after.map(({ thai }) => thai).join("  ");
  const longest = together.length > order.thai.length ? together : order.thai;
  return (
    <ThaiWindow
      {...shown}
      label="In Thai (for the vendor)"
      thai={lines.join(" ")}
      rows={after.length === 0 ? orderParts(order).thaiRows : lines}
      nameLabel="Your order (for you)"
      name={
        chosen.length === 0
          ? dish.name
          : `${dish.name}. ${chosen.map(({ meaning }) => meaning).join(" ")}`
      }
      detail={dish.description}
      remark={notEverything}
      playback={order.clip && playback}
      {...(after.length > 0 && { playLabel: playWith(after.length) })}
      note={note}
      trigger={
        <button
          type="button"
          aria-label="Show the vendor"
          className="flex shrink-0 flex-wrap forced-colors:border items-center justify-between gap-x-4 rounded-[1.625rem] bg-card py-2 pr-5 pl-6.5 text-left text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted/70 active:scale-98 motion-reduce:active:scale-100 tall:py-3.5"
        >
          <span
            {...voiced}
            lang="th"
            className="min-w-0 flex-1 basis-40 font-thai leading-[1.7] wrap-anywhere"
            style={{ fontSize: `${vendorSize(longest, window) / 16}rem` }}
          >
            {order.thai}
            {after.length > 0 && (
              <span className="flex flex-wrap gap-x-4">
                {after.map(({ thai }) => (
                  <span key={thai}>{thai}</span>
                ))}
              </span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-2 text-ui-md font-medium">
            Show the vendor
            <Chevron direction="forward" className="size-5 text-muted-foreground" />
          </span>
        </button>
      }
    />
  );
}
