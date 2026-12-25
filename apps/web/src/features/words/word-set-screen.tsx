import {
  phraseGate,
  type TopicSummary,
  type Voice,
  type WordSetSummary,
} from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { Clock } from "../../billing/clock.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { toneText } from "../../components/tone-syllables.tsx";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { PricesRow } from "../price-drill/prices-row.tsx";
import { listSearch, originSearch, type SetOrigin } from "../saved/list-search.ts";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { hasPicture, TopicPicture } from "../topics/topic-picture.tsx";
import { seePass } from "../topics/topic-words.ts";
import { PlayAllButton } from "./play-all-button.tsx";
import {
  closingTitle,
  countSetWords,
  hasLanes,
  letterParts,
  noteParts,
  wordsOf,
  wordsTitle,
} from "./set-words.ts";
import { GLIDE_MS } from "./glide-scroll.ts";
import { closingRowOf, FADE_MS, rowsOf, usePlayAll, type PlayAllHere } from "./use-play-all.ts";
import type { SetWords } from "./use-set-words.ts";
import { WaitingWordRow, WordRow } from "./word-row.tsx";

export interface WordSetScreenProps {
  set: WordSetSummary;
  words: SetWords;
  /** Where the set was opened, unless it is the list of Phrases. */
  from: SetOrigin | undefined;
  /** The Topic of the set, where Back leads when the set was opened there. */
  topic: Pick<TopicSummary, "id" | "title"> | undefined;
  /** Whether the set leads to Listen to prices. */
  hasPrices?: boolean;
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  audio: AudioPlayer;
  clock: Pick<Clock, "sleep">;
  voice: Voice;
  motion?: RideMotion | undefined;
  focusReturn: FocusReturn;
  /** Hears a tap on the arrow back. */
  onBack?: () => void;
}

/**
 * One Word Set on a phone, a pushed screen: a row for each word, which plays in place, and at the end the
 * phrase that uses one of them. A locked set shows its English words and the way to the Thailand Pass.
 */
export function WordSetScreen({
  set,
  words,
  from,
  topic,
  hasPrices = false,
  access,
  audio,
  clock,
  voice,
  motion,
  focusReturn,
  onBack,
}: WordSetScreenProps) {
  const gate = phraseGate(set, access);
  const state = gate === "open" ? words.state : gate;
  const topicBehind = from === "topic" ? topic : undefined;
  const passButton = useOpener(focusReturn, openerIn(wordsOf(set.id), "pass"));
  const hint = useRef<HTMLParagraphElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const smallStop = useRef<HTMLButtonElement>(null);
  const playAll = usePlayAll({ cards: words.cards, voice, clock, motion, page });
  const isOn = playAll.state.at !== undefined;
  const isWaiting = state === "loading";
  const hasPlayAll = isWaiting || (state === "ready" && playAll.canPlay);
  useStopFocus(smallStop, page, playAll);

  return (
    <ScreenFrame
      slot="word-set"
      className="lg:mx-auto lg:w-full lg:max-w-120"
      headerClassName="px-3"
      header={
        <Link
          {...(topicBehind === undefined
            ? ({ to: "/phrases/words", search: originSearch(from) } as const)
            : ({ to: "/topics/$id", params: { id: topicBehind.id } } as const))}
          resetScroll={false}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label={`Back to ${topicBehind?.title ?? wordsTitle}`}
          className={iconButtonClassName}
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      {...(state === "locked" || state === "failed"
        ? {
            footerClassName: cn(
              actBarClassName,
              "bg-linear-to-b from-transparent to-background to-30%",
            ),
            footer:
              state === "locked" ? (
                <Link to="/plans" search={{ set: set.id }} {...passButton} className={actClassName}>
                  {seePass}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    hint.current?.focus({ preventScroll: true });
                    words.retry();
                  }}
                  className={actClassName}
                >
                  Try again
                </button>
              ),
          }
        : hasPlayAll
          ? {
              footerClassName: cn(actBarClassName, "@container pointer-events-none isolate"),
              footer: (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-0 -z-10 bg-linear-to-b from-transparent to-background to-30% transition-opacity duration-140 ease-settle",
                      !isOn && "@max-[264px]:opacity-0",
                    )}
                  />
                  <PlayAllButton
                    isOn={isOn}
                    isWaiting={isWaiting}
                    onToggle={playAll.toggle}
                    className="min-h-16 w-full gap-2 px-5 py-2 text-ui-lead-lg @max-[264px]:hidden"
                  />
                  <PlayAllButton
                    ref={smallStop}
                    isOn
                    isWaiting={!isOn}
                    onToggle={playAll.toggle}
                    className="mx-auto min-h-12 gap-1.5 pr-5 pl-3.5 text-ui-lead @min-[264px]:hidden"
                  />
                </>
              ),
            }
          : {})}
    >
      <div ref={page} className="@container flex flex-1 flex-col px-6">
        <div className="flex min-h-31.5 items-start justify-between gap-4 pb-3.5">
          <div className="flex min-w-0 flex-1 flex-col items-start pt-2.5">
            <h1 tabIndex={-1} className="text-ui-xl font-medium text-balance outline-none">
              {set.title}
            </h1>
            <p className="flex flex-wrap gap-x-3.5 pt-1.5 text-ui-sm text-muted-foreground">
              {state === "locked" ? (
                <span className="flex gap-2">
                  <LockIcon className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {countSetWords(set)} with{" "}
                    <span className="inline-block">the Thailand Pass</span>
                  </span>
                </span>
              ) : (
                <span>{countSetWords(set)}</span>
              )}
              {set.hasPreviewAudio && (state === "ready" || state === "loading") && (
                <span>Preview Audio</span>
              )}
            </p>
            {(state === "ready" || state === "loading") && <LettersLink set={set} />}
          </div>
          {hasPicture(set.id) && (
            <TopicPicture
              topic={set.id}
              drawing="large"
              className="hidden size-28 rounded-[28px] @min-[264px]:block"
            />
          )}
        </div>
        {hasPlayAll && (
          <PlayAllButton
            isOn={false}
            isWaiting={isWaiting}
            isAway={isOn}
            onToggle={playAll.toggle}
            className="mb-4 min-h-16 w-full gap-2 px-5 py-2 text-ui-lead-lg @min-[264px]:hidden"
          />
        )}
        {state === "ready" || state === "loading" || state === "failed" ? (
          <Hint
            line={hint}
            set={set}
            state={state}
            cards={words.cards}
            hasSound={playAll.canPlay}
          />
        ) : null}
        {state === "ready" ? (
          <WordRows
            set={set}
            cards={words.cards}
            isLate={words.isLate}
            playAll={playAll}
            audio={audio}
            voice={voice}
            motion={motion}
          />
        ) : state === "loading" ? (
          <ul aria-label={wordsTitle} className="-mx-4 pt-3">
            {set.words.map((word, index) => (
              <WaitingWordRow key={word.id} {...word} index={index} />
            ))}
          </ul>
        ) : (
          <ul aria-label={wordsTitle} className={state === "failed" ? "pt-3" : undefined}>
            {set.words.map(({ id, meaning }) => (
              <li
                key={id}
                data-slot="text-word-row"
                className={cn(
                  "flex min-h-11 items-center py-2 text-ui-lead",
                  state !== "failed" && "text-muted-foreground",
                )}
              >
                {meaning}
              </li>
            ))}
          </ul>
        )}
        {(state === "ready" || state === "loading") && (
          <div data-slot="ways-on" className="@container -mx-4 mt-4 flex flex-col gap-2">
            <ClosingRow set={set} from={from} focusReturn={focusReturn} />
            {hasPrices && (
              <div className="px-1">
                <PricesRow
                  access={access}
                  list={wordsOf(set.id)}
                  search={{ set: set.id, ...originSearch(from) }}
                  focusReturn={focusReturn}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </ScreenFrame>
  );
}

const actBarClassName =
  "pt-11 pr-[max(24px,env(safe-area-inset-right,0px))] pb-[max(24px,env(safe-area-inset-bottom,0px))] pl-[max(24px,env(safe-area-inset-left,0px))]";
const actClassName =
  "screen-act flex min-h-16 w-full items-center justify-center rounded-full bg-primary px-5 py-2 text-center text-ui-lead-lg font-medium text-primary-foreground transition-[scale] duration-120 ease-settle touch-control active:scale-97 motion-reduce:active:scale-100";

interface SetProps {
  set: WordSetSummary;
}

/** The way to the Sound Spelling intro. It names the letters of this set that a beginner cannot guess. */
function LettersLink({ set }: SetProps) {
  const letters = letterParts(set.specialLetters);
  return (
    <SoundsLink
      name={openerIn(wordsOf(set.id), "sounds")}
      label={
        letters.length === 0
          ? soundsTitle
          : `How to read ${letters.map(({ before, letter }) => before + letter).join("")}, how to read the sounds`
      }
      className="-mt-1.5 -ml-3 flex min-h-11 items-center gap-1 rounded-full py-1 pr-2 pl-3 text-[15px] leading-5 font-medium touch-control active:bg-muted"
    >
      {letters.length === 0 ? (
        <span>{soundsTitle}</span>
      ) : (
        <span>
          How to read{" "}
          <span className="whitespace-nowrap">
            {letters.map(({ letter, before }) => (
              <span key={letter}>
                {before}
                <span className="font-sound font-semibold">{letter}</span>
              </span>
            ))}
          </span>
        </span>
      )}
      <Chevron direction="forward" className="size-4 shrink-0 text-muted-foreground" />
    </SoundsLink>
  );
}

interface HintProps extends SetProps {
  /** Takes the focus from "Try again", which goes when it is pressed. */
  line: RefObject<HTMLParagraphElement | null>;
  state: SetWords["state"];
  cards: readonly RowCard[];
  hasSound: boolean;
}

/** What to do with the words, and what their lines and colours mean. */
function Hint({ line, set, state, cards, hasSound }: HintProps) {
  const { note = "Each line and colour shows how your voice moves." } = set;
  const isSilent = state === "ready" && !hasSound;
  return (
    <div>
      <p ref={line} role="status" tabIndex={-1} className="text-ui-lead">
        {state === "loading" ? (
          "Loading the Thai words."
        ) : state === "failed" ? (
          <>
            The Thai words did not load. <br />
            Check your connection and try again.
          </>
        ) : isSilent ? (
          "The sound for these words is not ready yet. You can read them now."
        ) : (
          <>
            <span className="pointer-fine:hidden">Tap</span>
            <span className="hidden pointer-fine:inline">Click</span> a word to hear it.
          </>
        )}
      </p>
      {state !== "failed" && !isSilent && (
        <p className="text-[14px] leading-5.5 text-pretty text-muted-foreground">
          {noteParts(note, cards).map(({ text, tone }, index) =>
            tone === undefined ? (
              text
            ) : (
              <span key={index} className={cn("font-sound font-semibold", toneText[tone])}>
                {text}
              </span>
            ),
          )}
        </p>
      )}
    </div>
  );
}

interface WordRowsProps extends SetProps {
  cards: readonly RowCard[];
  playAll: PlayAllHere;
  isLate: boolean;
  audio: AudioPlayer;
  voice: Voice;
  motion: RideMotion | undefined;
}

function WordRows({ set, cards, playAll, ...row }: WordRowsProps) {
  const [last, setLast] = useState<string | undefined>(undefined);
  const { state, message, tapRow, onHeard, onBroken } = playAll;
  const { at, turn, failed } = state;
  if (at !== undefined && last !== undefined) setLast(undefined);
  const tap = useCallback(
    (index: number, id: string, isPointer: boolean) => {
      const isDealtWith = tapRow(index, isPointer);
      if (!isDealtWith) setLast(id);
      return isDealtWith;
    },
    [tapRow],
  );
  const lanes = hasLanes(cards);
  return (
    <>
      <ul
        aria-label={set.title}
        data-ride-still={at === undefined ? undefined : ""}
        data-slides={at?.slides === true ? "" : undefined}
        className="word-rows -mx-4 pt-3"
        style={fillTimes}
      >
        {cards.map((card, index) => (
          <WordRow
            key={card.id}
            card={card}
            index={index}
            isLast={at === undefined ? card.id === last : index === at.index}
            onTap={tap}
            step={index === at?.index ? at.step : undefined}
            turn={index === at?.index ? turn : 0}
            isPassedOver={failed.includes(card.id)}
            onHeard={onHeard}
            onBroken={onBroken}
            lanes={lanes}
            {...row}
          />
        ))}
      </ul>
      <p aria-live="polite" className="pt-2 text-ui-sm text-muted-foreground empty:pt-0">
        {message}
      </p>
    </>
  );
}

const fillTimes: FillTimes = { "--fill-slide": `${GLIDE_MS}ms`, "--fill-fade": `${FADE_MS}ms` };

type FillTimes = CSSProperties & Readonly<Record<`--fill-${string}`, string>>;

interface ClosingRowProps extends SetProps {
  from: SetOrigin | undefined;
  focusReturn: FocusReturn;
}

/**
 * With large text Play all scrolls with the page and a small Stop at the bottom has the focus meanwhile. It
 * gives the focus to the row that opens the phrase at the end, and to the row that played after Stop.
 */
function useStopFocus(
  stop: RefObject<HTMLButtonElement | null>,
  page: RefObject<HTMLElement | null>,
  { state: { at, hasEnded } }: PlayAllHere,
): void {
  const isOn = at !== undefined;
  const place = useRef<number>(undefined);
  useLayoutEffect(() => {
    if (at !== undefined) place.current = at.index;
  }, [at]);
  useLayoutEffect(() => {
    if (isOn) {
      if (
        document.activeElement === document.body ||
        page.current?.contains(document.activeElement)
      )
        stop.current?.focus({ preventScroll: true });
      return;
    }
    const played = place.current;
    if (played === undefined || document.activeElement !== stop.current) return;
    const next = hasEnded
      ? closingRowOf(page.current)
      : rowsOf(page.current)[played]?.querySelector("button");
    next?.focus({ preventScroll: true });
  }, [hasEnded, isOn, page, stop]);
}

/** The phrase that uses a word of the set. */
function ClosingRow({ set, from, focusReturn }: ClosingRowProps) {
  const opener = useOpener(focusReturn, openerIn(wordsOf(set.id), "phrase"));
  return (
    <Link
      to="/phrases/$id"
      params={{ id: set.phrase.id }}
      search={listSearch(undefined, { id: set.id, ...originSearch(from) })}
      {...opener}
      data-slot="closing-row"
      className="flex min-h-18.5 scroll-mt-20 scroll-mb-32 items-center gap-3 rounded-3xl bg-card py-3.5 pr-2 pl-4 text-card-foreground transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-muted"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-ui-lead font-medium">{closingTitle(set)}</span>{" "}
        <span className="text-ui-sm text-muted-foreground">“{set.phrase.meaning}”</span>
      </span>
      <span className="flex w-9 shrink-0 items-center justify-center text-muted-foreground">
        <Chevron direction="forward" className="size-5.5" />
      </span>
    </Link>
  );
}
