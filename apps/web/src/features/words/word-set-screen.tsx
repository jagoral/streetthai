import { phraseGate, type TopicSummary, type Voice, type WholeWordSet } from "@streetthai/content";
import { Link, linkOptions } from "@tanstack/react-router";
import { useLayoutEffect, useRef, type RefObject } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { Clock } from "../../billing/clock.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { useWayBack } from "../../lib/came-from.tsx";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { PricesRow } from "../price-drill/prices-row.tsx";
import { originSearch, type SetOrigin } from "../saved/list-search.ts";
import { hasPicture, TopicPicture } from "../topics/topic-picture.tsx";
import { seePass } from "../topics/topic-words.ts";
import { EnglishFirstSwitch } from "./english-first-switch.tsx";
import type { EnglishFirst } from "./english-first.ts";
import { NotOrQuestion } from "./not-or-question.tsx";
import { PlayAllButton } from "./play-all-button.tsx";
import type { PhraseBehind } from "./phrase-words.ts";
import { countSetWords, wordsOf, wordsTitle } from "./set-words.ts";
import { closingRowOf, rowsOf, usePlayAll, type PlayAllHere } from "./use-play-all.ts";
import type { SetWords } from "./use-set-words.ts";
import { WaitingWordRow } from "./word-row.tsx";
import {
  ClosingRow,
  Hint,
  ReadingLink,
  SaidLine,
  SetNote,
  useWordPictures,
  WordRows,
} from "./word-set-parts.tsx";

export interface WordSetScreenProps {
  set: WholeWordSet;
  words: SetWords;
  /** Where the set was opened, unless it is the list of Phrases. */
  from: SetOrigin | undefined;
  /** The Topic of the set, where Back leads when the set was opened there. */
  topic: Pick<TopicSummary, "id" | "title"> | undefined;
  /** The phrase that the set was opened on, where Back then leads. */
  phrase?: PhraseBehind | undefined;
  /** Whether the set leads to Listen to prices. */
  hasPrices?: boolean;
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  audio: AudioPlayer;
  clock: Pick<Clock, "sleep">;
  /** Whether a screen reader says each English word during Play all. */
  englishFirst: EnglishFirst;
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
  phrase,
  hasPrices = false,
  access,
  audio,
  clock,
  englishFirst,
  voice,
  motion,
  focusReturn,
  onBack,
}: WordSetScreenProps) {
  const gate = phraseGate(set, access);
  const state = gate === "open" ? words.state : gate;
  const back = useWayBack(wayBack(phrase, from === "topic" ? topic : undefined));
  const passButton = useOpener(focusReturn, openerIn(wordsOf(set.id), "pass"));
  const hint = useRef<HTMLParagraphElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const smallStop = useRef<HTMLButtonElement>(null);
  const pictures = useWordPictures({ set });
  const playAll = usePlayAll({
    cards: words.cards,
    voice,
    audio,
    clock,
    englishFirst,
    motion,
    page,
    hasPictures: pictures !== undefined,
  });
  const isOn = playAll.state.at !== undefined;
  const isWaiting = state === "loading";
  const hasPlayAll = isWaiting || (state === "ready" && playAll.canPlay);
  useStopFocus(smallStop, page, playAll);

  return (
    <ScreenFrame
      slot="word-set"
      headerClassName="px-3"
      header={
        <Link
          {...back.link}
          resetScroll={false}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label={`Back to ${back.name}`}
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
                  <div className="relative @max-[264px]:hidden">
                    {!isWaiting && <EnglishFirstSwitch setting={englishFirst} />}
                    <PlayAllButton
                      isOn={isOn}
                      isWaiting={isWaiting}
                      onToggle={playAll.toggle}
                      className="min-h-16 w-full gap-2 px-5 py-2 text-ui-lead-lg"
                    />
                  </div>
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
                <span>AI voice</span>
              )}
            </p>
            {(state === "ready" || state === "loading") && <ReadingLink set={set} />}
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
          <div className="relative -mx-4 mb-4 @min-[264px]:hidden">
            {!isWaiting && <EnglishFirstSwitch setting={englishFirst} />}
            <PlayAllButton
              isOn={false}
              isWaiting={isWaiting}
              isAway={isOn}
              onToggle={playAll.toggle}
              className="min-h-16 w-full gap-1 py-2 pr-2.5 pl-0.5 text-ui-md"
            />
          </div>
        )}
        {state === "ready" || state === "loading" || state === "failed" ? (
          <>
            <Hint set={set} line={hint} state={state} hasSound={playAll.canPlay} />
            {(state === "loading" || playAll.canPlay) && <SetNote set={set} />}
          </>
        ) : null}
        {state === "ready" ? (
          <>
            <WordRows
              set={set}
              cards={words.cards}
              pictures={pictures}
              isLate={words.isLate}
              playAll={playAll}
              audio={audio}
              voice={voice}
              motion={motion}
              className="-mx-4 pt-3"
            />
            <p aria-live="polite" className="pt-2 text-ui-sm text-muted-foreground empty:pt-0">
              {playAll.message}
            </p>
            <SaidLine playAll={playAll} />
            <NotOrQuestion
              set={set}
              playAll={playAll}
              audio={audio}
              voice={voice}
              motion={motion}
              className="-mx-4 mt-4"
            />
          </>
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
            <ClosingRow
              set={set}
              access={access}
              from={from}
              focusReturn={focusReturn}
              className="scroll-mt-20 scroll-mb-32"
            />
            {hasPrices && (
              <div className="[&>a]:pl-4 [&>a]:scroll-mt-20 [&>a]:scroll-mb-32">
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

const actBarClassName = "px-2 pt-11 pb-[max(24px,env(safe-area-inset-bottom,0px))]";
const actClassName =
  "screen-act flex min-h-16 w-full items-center justify-center rounded-full bg-primary px-5 py-2 text-center text-ui-lead-lg font-medium text-primary-foreground transition-[scale] duration-120 ease-settle touch-control active:scale-97 motion-reduce:active:scale-100";

/**
 * With large text Play all scrolls with the page and a small Stop at the bottom has the focus meanwhile. It
 * gives the focus to the row that opens the phrase at the end, and to the row that played after Stop, or at
 * the end of a set without a row for its phrase.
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
    const word = rowsOf(page.current)[played]?.querySelector("button");
    const next = hasEnded ? (closingRowOf(page.current) ?? word) : word;
    next?.focus({ preventScroll: true });
  }, [hasEnded, isOn, page, stop]);
}

/** Where the arrow leads: to the phrase or the Topic that the set was opened in, or to the list of sets. */
function wayBack(phrase: PhraseBehind | undefined, topic: WordSetScreenProps["topic"]) {
  if (phrase !== undefined) {
    return {
      name: asTitle(phrase.meaning),
      link: linkOptions({ to: "/phrases/$id", params: { id: phrase.id } }),
    };
  }
  if (topic !== undefined) {
    return {
      name: topic.title,
      link: linkOptions({ to: "/topics/$id", params: { id: topic.id } }),
    };
  }
  return { name: wordsTitle, link: linkOptions({ to: "/phrases/words" }) };
}
