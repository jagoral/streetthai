import {
  voices,
  type Dish,
  type DishSentence,
  type OrderChange,
  type OrderChangeId,
  type Voice,
} from "@streetthai/content";
import { spokenWords } from "@streetthai/ui";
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
import { livingPlateFiles } from "./pictures/files.ts";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { vowelHelp } from "../sounds/vowel-help.ts";
import { onlyNewVowelIn } from "../sounds/vowels-in.ts";
import { AddToOrder } from "./add-to-order.tsx";
import { dishGroups, inMenuOrder, kindTitles } from "./dish-groups.ts";
import { dishListName } from "./dish-list-name.ts";
import { DishPlate } from "./dish-plate.tsx";
import { dishWayBack, type DishSearch } from "./dish-way-back.ts";
import { notEverything, whatTheLinesAre, whyTheNameDiffers } from "./dish-words.ts";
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
        className="tablecloth flex w-[46%] shrink-0 flex-col px-10 pt-4 pb-8 tall:snug:px-14 tall:pt-6 tall:pb-10 grand:px-22"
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
            chosen={said.askedOf(slug)}
            className={side === 0 ? "dish-plate" : "dish-plate next-plate"}
          />
        </div>
        <div className="pb-4 tall:pb-6">
          <AddToOrder
            changes={changes}
            chosen={said.chosen}
            onToggle={(id) => {
              endLine(running);
              said.toggle(id);
            }}
          />
        </div>
        <SameKind
          dishes={dishes}
          dish={dish}
          askedOf={said.askedOf}
          search={search}
          memory={memory}
        />
      </div>
      <Order
        key={slug}
        dish={dish}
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
  readonly askedOf: DishOrder["askedOf"];
  readonly search: DishSearch;
  readonly memory: StageMemory;
}

/** The dishes of the same kind, one stop for Tab. The name of a dish stands under it at the pointer and the focus. */
function SameKind({ dishes, dish, askedOf, search, memory }: SameKindProps) {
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
              {candidate.slug in livingPlateFiles ? (
                <LivingPlate
                  dish={candidate}
                  chosen={askedOf(candidate.slug)}
                  className={smallPlate}
                />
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

interface OrderProps extends Omit<DishDesktopProps, "dishes" | "search" | "onBack" | "changes"> {
  readonly said: DishOrder;
  readonly running: RunningLine;
}

/**
 * The dish in words, and the lesson: the order and every extra, one of them large, with Play. An extra that is
 * added comes up large, and a click on a line says it.
 */
function Order({
  dish,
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
  const ids = chosen.map(({ id }) => id);
  const [picked, setPicked] = useState<Picked>({ id: undefined, among: ids });
  const added = ids.find((id) => !picked.among.includes(id));
  if (added !== undefined || picked.among.length !== ids.length)
    setPicked({ id: added ?? picked.id, among: ids });
  const whole = useSpokenLines({ audio, urls: said.urls, playbackRate });
  const change =
    whole.at === undefined ? chosen.find(({ id }) => id === picked.id) : chosen[whole.at - 1];
  const sentence = change?.lines[voice] ?? order;
  const amount = amountOf(order);
  const [playsAtOnce] = useState(() => memory.takePlay(dish.slug));
  const { playback, isYourTurn } = useSaidTwice({
    running,
    audio,
    clip: sentence.clip,
    playbackRate,
    playsAtOnce,
  });
  const ride = useBallRide({
    playback:
      whole.at === undefined
        ? { status: isYourTurn ? "idle" : playback.status, clipTime: playback.clipTime }
        : whole,
    line: sentence,
    motion,
    carry: audio,
  });
  const lines = [
    {
      id: undefined,
      says: amount === undefined ? dish.name : `${dish.name}, ${amount}`,
      line: order,
    },
    ...chosen.map((asked) => ({
      id: asked.id,
      says: asked.meaning,
      line: asked.lines[voice],
    })),
  ];
  const canPlay = sentence.clip !== undefined;
  const playWhole = () => {
    const starts = whole.status !== "playing";
    endLine(running);
    if (!starts) return whole.stop();
    running.current = whole.stop;
    whole.toggle();
  };
  useStageKeys({ " ": canPlay ? playback.toggle : undefined });
  const note = sentence.clip?.source === "preview" ? "AI voice" : undefined;
  const status = !canPlay
    ? undefined
    : playback.status === "idle" && whole.at === undefined && canSayWords(sentence)
      ? "Click a word to hear it alone"
      : whole.at === undefined
        ? "Listen, say it, listen again"
        : "The whole order";
  const advice = adviceFor(dish.slug);
  const hasRoom = window.width >= 1800 || (window.width >= 1200 && dish.name.length <= longName);
  const vowel = onlyNewVowelIn(sentence.syllables);
  const nameDiffers = whyTheNameDiffers[dish.slug];
  return (
    <div
      data-ride-scroller=""
      className="flex min-w-0 flex-1 flex-col overflow-y-auto px-10 pt-2 pb-2.5 [@media(44rem<height<=50rem)]:pt-5 tall:snug:px-14 tall:pt-8 tall:pb-6 grand:px-20 grand:pt-12"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h1 className="text-[2.25rem] leading-9 font-medium tracking-[-0.03em] text-balance wrap-anywhere tall:text-[2.75rem] tall:leading-13 grand:text-[5.5rem] grand:leading-23">
          {dish.name}
        </h1>
        <div className="-mr-2 shrink-0">
          <StageChoice
            label={politeLabel}
            options={voices.map((value) => ({
              value,
              text: politeText(dish.sentences[value].particle, value, hasRoom),
            }))}
            chosen={voice}
            onChoose={(next) => {
              endLine(running);
              onVoiceChange(next);
            }}
            sound
          />
        </div>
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
      <Caution className="pt-1 [@media(44rem<height<=50rem)]:pt-2.5 text-ui-md text-pretty tall:pt-3 grand:text-[1.1875rem] grand:leading-6.75">
        {notEverything}
      </Caution>
      <section
        aria-label="Learn to say it"
        className="flex flex-1 shrink-0 flex-col py-0.5 [@media(44rem<height<=50rem)]:pt-2.5 tall:pt-5 tall:pb-3"
      >
        <ol aria-label="Your order, line by line" className="flex flex-1 flex-col">
          {lines.map(({ id, says, line }, index) =>
            id === change?.id ? (
              <li
                key={id ?? "order"}
                className="flex flex-1 flex-col [@media(height>44rem)]:snug:not-last:pb-2.5"
              >
                <div className="flex flex-wrap items-baseline gap-x-3 pt-0.5 text-ui-md [@media(44rem<height<=50rem)]:pb-2 tall:pb-3 grand:text-ui-lead-lg">
                  <LineNumber place={index} of={lines.length} />
                  <p className="font-medium">{says}</p>
                  <p aria-live="polite" className="text-muted-foreground">
                    {isYourTurn ? (
                      <span className="font-medium text-foreground">Your turn: say it</span>
                    ) : (
                      status
                    )}
                  </p>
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
              </li>
            ) : (
              <li key={id ?? "order"}>
                <button
                  type="button"
                  data-slot="closed-line"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    endLine(running);
                    setPicked({ id, among: ids });
                  }}
                  className="-mx-3 flex h-8 w-[calc(100%+1.5rem)] flex-wrap items-center gap-x-3 overflow-hidden rounded-full px-3 text-left text-ui-md leading-8 transition-colors duration-120 hover:bg-secondary tall:h-11 tall:leading-11 grand:text-ui-lead-lg"
                >
                  <LineNumber place={index} of={lines.length} />
                  <span className="font-sound font-semibold">{soundOf(line)}</span>{" "}
                  <span className="text-muted-foreground">{says}</span>
                </button>
              </li>
            ),
          )}
        </ol>
        {chosen.length === 0 && nameDiffers !== undefined && (
          <p className="text-ui-sm tall:pt-1 tall:text-ui-md">{nameDiffers}</p>
        )}
        <p
          data-slot="about-sounds"
          className="pt-0.5 text-ui-sm text-pretty text-muted-foreground tall:pt-1 tall:text-ui-md"
        >
          {vowel === undefined ? (
            whatTheLinesAre
          ) : (
            <>
              <span className="pr-0.5 font-sound text-ui-lead leading-none font-semibold text-foreground">
                {vowel}
              </span>{" "}
              {vowelHelp[vowel]}
            </>
          )}{" "}
          <SoundsLink
            name="dish-sounds"
            className="whitespace-nowrap underline underline-offset-4 hover:text-foreground"
          >
            {soundsTitle}
          </SoundsLink>
        </p>
      </section>
      <div className="flex shrink-0 flex-wrap items-center gap-4 pt-1 max-snug:gap-2 max-roomy:[&_kbd]:hidden tall:pt-4.5">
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
        {chosen.length > 0 && canPlay && (
          <button
            type="button"
            aria-pressed={whole.status === "playing"}
            onMouseDown={keepFocus}
            onClick={playWhole}
            className="h-13 shrink-0 rounded-full bg-card px-4 text-ui-md font-medium text-card-foreground transition-[scale,background-color,color] duration-120 ease-settle active:scale-96 aria-pressed:bg-primary aria-pressed:text-primary-foreground motion-reduce:active:scale-100 forced-colors:border"
          >
            Play all
          </button>
        )}
        {note !== undefined && (
          <p className="ml-auto shrink-0 text-ui-sm text-muted-foreground grand:text-ui-md">
            {note}
          </p>
        )}
      </div>
      <StageClipError playback={playback} />
    </div>
  );
}

interface Picked {
  /** The extra whose line stands large, or `undefined` for the order. */
  readonly id: OrderChangeId | undefined;
  /** The extras in the order when it was picked, by id, because a page that loads again brings new objects. */
  readonly among: readonly OrderChangeId[];
}

interface LineNumberProps {
  readonly place: number;
  readonly of: number;
}

/** The place of a line in the order. A line that stands alone has none. */
function LineNumber({ place, of }: LineNumberProps) {
  return of === 1 ? null : <span className="text-muted-foreground">{place + 1} </span>;
}

function soundOf({ syllables }: DishSentence): string {
  return spokenWords(syllables)
    .map((word) => word.map(({ soundSpelling }) => soundSpelling).join("-"))
    .join(" ");
}

/** The polite word, with who says it where that stands beside the name of the dish. */
function politeText(word: string, voice: Voice, hasRoom: boolean): string {
  return hasRoom ? `${voice === "male" ? "Men" : "Women"} say ${word}` : word;
}

/** The longest name, in letters, that leaves room for who says which polite word. */
const longName = 13;
const smallPlate = "w-11 max-w-full snug:w-12.5 roomy:w-15 grand:w-21";
const politeLabel = "Polite word";
const noChanges: readonly OrderChange[] = [];
/** The smallest words of an order, in frame px. They grow into the room that the text over them leaves. */
const leastWord = 24;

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
  const amount = amountOf(order);
  const says = amount === undefined ? dish.name : `${dish.name}, ${amount}`;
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
        chosen.length === 0 ? says : `${says}. ${chosen.map(({ meaning }) => meaning).join(" ")}`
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
