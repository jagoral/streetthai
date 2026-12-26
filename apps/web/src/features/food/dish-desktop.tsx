import {
  voices,
  type Dish,
  type OrderChange,
  type OrderChangeId,
  type Voice,
} from "@streetthai/content";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { Chevron } from "../../components/chevron.tsx";
import { PlayButton } from "../../components/play-button.tsx";
import { SelectionPill } from "../../components/selection-pill.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useShownInHistory } from "../../lib/shown-in-history.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { isPlainClick, takesFocus, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint, StageChoice, StagePlayer, StageSlower } from "../../stage/stage-controls.tsx";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import { ThaiWindow } from "../../stage/thai-window.tsx";
import { StageClipError } from "../phrases/phrase-stage.tsx";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { Added, AddToOrder } from "./add-to-order.tsx";
import { dishGroups, inMenuOrder, kindTitles } from "./dish-groups.ts";
import { dishListName } from "./dish-list-name.ts";
import { DishPlate } from "./dish-plate.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { notEverything, whatTheLinesAre } from "./dish-words.ts";
import { LivingPlate } from "./living-plate.tsx";
import { amountOf } from "./order-amount.ts";
import { orderParts } from "./order-parts.ts";
import { canSayWords, OrderWords } from "./order-words.tsx";
import { adviceFor, TasteAdvice, TasteLine } from "./taste-line.tsx";
import { Caution } from "./taste-marks.tsx";
import { playWith, useStopOnClose } from "./show-the-vendor.tsx";
import { useDishOrder, type DishOrder } from "./use-dish-order.ts";
import { useSaidTwice, type RunningLine } from "./use-said-twice.ts";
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
  changes = noChanges,
  voice,
  ...rest
}: DishDesktopProps) {
  const said = useDishOrder(dish, changes, voice);
  const running = useRef<(() => void) | undefined>(undefined);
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
        className="tablecloth flex w-[46%] shrink-0 flex-col px-10 pt-4 pb-5 tall:snug:px-14 tall:pt-6 tall:pb-7.5 grand:px-22"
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
          <ForTheVendor
            key={slug}
            dish={dish}
            said={said}
            audio={rest.audio}
            slower={rest.slower}
            onOpen={() => endLine(running)}
          />
        </div>
        <div className="grid min-h-0 flex-1 place-items-center py-3" style={sideStyle(side)}>
          <LivingPlate
            key={slug}
            dish={dish}
            chosen={said.chosen}
            className={side === 0 ? "dish-plate" : "dish-plate next-plate"}
          />
        </div>
        <div className="pb-4 tall:pb-6">
          <AddToOrder changes={changes} chosen={said.chosen} onToggle={said.toggle} />
        </div>
        <SameKind dishes={dishes} dish={dish} search={search} memory={memory} />
      </div>
      <Order
        key={slug}
        dish={dish}
        changes={changes}
        said={said}
        running={running}
        voice={voice}
        memory={memory}
        {...rest}
      />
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

interface OrderProps extends Omit<DishDesktopProps, "dishes" | "search" | "onBack"> {
  readonly said: DishOrder;
  readonly running: RunningLine;
}

/**
 * The dish in words, and the lesson: the order and every extra, one of them large, with Play. An extra that is
 * added comes up large, and a click on a line says it.
 */
function Order({
  dish,
  changes = noChanges,
  said,
  running,
  audio,
  slower,
  voice,
  onVoiceChange,
  memory,
  motion,
}: OrderProps) {
  const window = useStageWindow();
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const { order, chosen } = said;
  const [picked, setPicked] = useState<Picked>({ id: undefined, chosen });
  if (picked.chosen !== chosen && picked.chosen.length !== chosen.length) {
    const added = chosen.find((change) => !picked.chosen.includes(change));
    setPicked({ id: added?.id, chosen });
  }
  const change = changes.find(({ id }) => id === picked.id);
  const sentence = change?.lines[voice] ?? order;
  const amount = amountOf(order);
  const [playsAtOnce] = useState(() => memory.takePlay(dish.slug));
  const { playback, isYourTurn, startWith } = useSaidTwice({
    running,
    audio,
    clip: sentence.clip,
    playbackRate,
    playsAtOnce,
  });
  const ride = useBallRide({
    playback: { status: isYourTurn ? "idle" : playback.status, clipTime: playback.clipTime },
    line: sentence,
    motion,
    carry: audio,
  });
  const canPlay = sentence.clip !== undefined;
  useStageKeys({ " ": canPlay ? playback.toggle : undefined });
  const note = sentence.clip?.source === "preview" ? "AI voice" : undefined;
  const status = !canPlay
    ? whatTheLinesAre
    : playback.status === "idle" && canSayWords(sentence)
      ? "Click a word to hear it alone"
      : "Listen, say it, listen again";
  const aboutSounds = (
    <p className="ml-auto flex items-baseline gap-x-5 text-ui-sm text-muted-foreground grand:text-ui-md">
      {note}
      <SoundsLink name="dish-sounds" className="underline underline-offset-4 hover:text-foreground">
        {soundsTitle}
      </SoundsLink>
    </p>
  );
  const advice = adviceFor(dish.slug);
  return (
    <div
      data-ride-scroller=""
      className="flex min-w-0 flex-1 flex-col overflow-y-auto px-10 pt-3 pb-3 tall:snug:px-14 tall:pt-8 tall:pb-6 grand:px-20 grand:pt-12"
    >
      <div className="flex flex-wrap items-baseline gap-x-4">
        <h1 className="text-[2.25rem] leading-9 font-medium tracking-[-0.03em] text-balance wrap-anywhere tall:text-[3.75rem] tall:leading-16 grand:text-[5.5rem] grand:leading-23">
          {dish.name}
        </h1>
        <Added
          chosen={chosen}
          className="text-ui-lead font-medium tall:text-ui-xl grand:text-ui-xl-wide"
        />
      </div>
      <div className="flex flex-wrap gap-x-5 pt-1 text-ui-lead-lg tall:block tall:pt-2 tall:text-[1.3125rem] tall:leading-7.25 grand:text-[1.6875rem] grand:leading-9">
        <p className="text-pretty">{dish.description}</p>
        <TasteLine slug={dish.slug} className="tall:pt-1.5" />
      </div>
      {dish.note !== undefined && (
        <p className="pt-2 text-ui-md text-pretty grand:text-[1.1875rem] grand:leading-6.75">
          {dish.note}
        </p>
      )}
      <TasteAdvice
        sentences={advice}
        className="pt-1 text-ui-md text-pretty grand:text-[1.1875rem] grand:leading-6.75"
      />
      <Caution className="pt-1 text-ui-md text-pretty tall:pt-3 grand:text-[1.1875rem] grand:leading-6.75">
        {notEverything}
      </Caution>
      <section
        aria-label="Learn to say it"
        className="flex flex-1 shrink-0 flex-col py-1.5 tall:pt-5 tall:pb-3"
      >
        {changes.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <Lines
              changes={changes}
              chosen={change?.id}
              onChoose={(next) => {
                const line = changes.find(({ id }) => id === next)?.lines[voice] ?? order;
                setPicked({ id: next, chosen });
                if (line === sentence) playback.toggle();
                else if (line.clip !== undefined) startWith(line.clip.url);
              }}
            />
            {aboutSounds}
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 pt-2 text-ui-md tall:pb-2 grand:text-ui-lead-lg">
          <p>
            <span className="font-medium">
              {change?.meaning ?? (amount === undefined ? dish.name : `${dish.name}, ${amount}`)}
            </span>{" "}
            <span aria-live="polite" className="pl-2 text-muted-foreground">
              {isYourTurn ? (
                <span className="font-medium text-foreground">Your turn: say it</span>
              ) : (
                status
              )}
            </span>
          </p>
          {changes.length === 0 && aboutSounds}
        </div>
        <OrderWords
          sentence={sentence}
          isOneRow={change !== undefined}
          largest={largestWord(window)}
          least={window.width >= 1800 ? 40 : leastWord}
          ride={canPlay ? ride : undefined}
          onPart={(part) => {
            const { clip } = sentence;
            if (clip === undefined) return;
            endLine(running);
            audio.playPart(clip.url, part);
          }}
        />
      </section>
      <div className="flex shrink-0 flex-wrap items-center gap-4 pt-2.5 max-snug:gap-2 max-roomy:[&_kbd]:hidden tall:pt-4.5">
        <StagePlayer
          play={
            canPlay && (
              <PlayButton
                playback={playback}
                label={`Play: ${change?.meaning ?? dish.name}`}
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
              endLine(running);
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

interface Picked {
  /** The extra whose line stands large, or `undefined` for the order. */
  readonly id: OrderChangeId | undefined;
  /** What was in the order when it was picked. */
  readonly chosen: readonly OrderChange[];
}

interface LinesProps {
  readonly changes: readonly OrderChange[];
  readonly chosen: OrderChangeId | undefined;
  readonly onChoose: (id: OrderChangeId | undefined) => void;
}

/** The lines of the lesson. A click says the line and shows it large. */
function Lines({ changes, chosen, onChoose }: LinesProps) {
  const lines = [{ id: undefined, name: "The order" }, ...changes];
  return (
    <div
      role="group"
      aria-label="Line to learn"
      className="relative grid max-w-full auto-cols-fr grid-flow-col self-start"
    >
      <SelectionPill
        current={lines.findIndex(({ id }) => id === chosen)}
        count={lines.length}
        className="bg-secondary"
      />
      {lines.map(({ id, name }) => (
        <button
          key={name}
          type="button"
          aria-pressed={id === chosen}
          onMouseDown={keepFocus}
          onClick={() => onChoose(id)}
          className="relative h-11 rounded-full px-4 text-ui-md font-medium text-muted-foreground transition-colors duration-120 hover:text-foreground aria-pressed:text-foreground snug:px-5"
        >
          {name}
        </button>
      ))}
    </div>
  );
}

const politeLabel = "Polite word";
const noChanges: readonly OrderChange[] = [];
/** The smallest words of an order, in frame px. They grow into the room that the text over them leaves. */
const leastWord = 26;

function largestWord({ width, height }: StageWindow): number {
  if (width >= 1800 && height >= 900) return 88;
  return Math.min(66, Math.round(height * 0.069), Math.round(width * 0.042));
}

function endLine(running: RunningLine): void {
  running.current?.();
  running.current = undefined;
}

interface ForTheVendorProps extends Pick<DishDesktopProps, "dish" | "audio" | "slower"> {
  readonly said: DishOrder;
  readonly onOpen: () => void;
}

/** Fills the window with the order as the vendor reads it. */
function ForTheVendor({
  dish,
  said: { order, after, chosen, urls },
  audio,
  slower,
  onOpen,
}: ForTheVendorProps) {
  const shown = useShownInHistory("vendor");
  const playbackRate = useSlower(slower) ? slowerRate : 1;
  const playback = useSpokenLines({ audio, urls, playbackRate });
  useStopOnClose(shown.open, playback);
  const lines = [order.thai, ...after.map(({ thai }) => thai)];
  return (
    <ThaiWindow
      {...shown}
      onOpen={onOpen}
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
