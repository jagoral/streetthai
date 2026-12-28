import { phraseGate } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { LockIcon } from "../../components/lock-icon.tsx";
import { openerIn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { coversCardsClassName } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageScroll } from "../../stage/stage-scroll.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { PricesRow } from "../price-drill/prices-row.tsx";
import { originSearch } from "../saved/list-search.ts";
import { hasPicture, TopicPicture } from "../topics/topic-picture.tsx";
import { seePass } from "../topics/topic-words.ts";
import { EnglishFirstSwitch } from "./english-first-switch.tsx";
import { stageFade } from "./moving/steady-rows.ts";
import { NotOrQuestion } from "./not-or-question.tsx";
import { PlayAllButton } from "./play-all-button.tsx";
import { countSetWords, rowsInTwoColumns, wordsOf, wordsTitle } from "./set-words.ts";
import { rowsOf, usePlayAll, type PlayAllHere } from "./use-play-all.ts";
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
import type { WordSetScreenProps } from "./word-set-screen.tsx";

export interface WordSetStageProps extends Omit<WordSetScreenProps, "topic" | "onBack"> {
  memory: StageMemory;
}

/**
 * One Word Set on a desktop stage: its words in two columns that read down and then across, with Play all
 * and the phrase that uses one of them always in sight under them. Enter is Play all and Stop; Up and Down
 * go from word to word and play them. Key it by the set.
 */
export function WordSetStage({
  set,
  words,
  from,
  hasPrices = false,
  access,
  audio,
  clock,
  englishFirst,
  voice,
  motion,
  focusReturn,
  memory,
}: WordSetStageProps) {
  const navigate = useNavigate();
  const window = useStageWindow();
  const gate = phraseGate(set, access);
  const state = gate === "open" ? words.state : gate;
  const scroller = useStageScroll(wordsOf(set.id), memory);
  const page = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const act = useRef<HTMLButtonElement>(null);
  const edges = useScrollEdges(scroller, words.cards);
  const pictures = useWordPictures({ set });
  const playAll = usePlayAll({
    cards: words.cards,
    voice,
    audio,
    clock,
    englishFirst,
    motion,
    page,
    scroller,
    hasPictures: pictures !== undefined,
  });
  const isOn = playAll.state.at !== undefined;
  const isWaiting = state === "loading";
  const hasPlayAll = isWaiting || (state === "ready" && playAll.canPlay);
  const passOpener = openerIn(wordsOf(set.id), "pass");
  const retry = () => {
    hint.current?.focus({ preventScroll: true });
    words.retry();
  };
  const { isStill, onHeard } = useWordKeys(page, act, playAll, state === "ready");

  useStageKeys({
    Enter:
      state === "locked"
        ? () => {
            focusReturn.opened(passOpener);
            void navigate({ to: "/plans", search: { set: set.id } });
          }
        : state === "failed"
          ? retry
          : state === "ready" && playAll.canPlay
            ? () => {
                playAll.toggle();
                act.current?.focus({ preventScroll: true });
              }
            : undefined,
  });

  const isTall = window.height >= 900 && window.width >= 1366;
  const headStays = window.height >= 700;
  const twoColumns = window.width >= 1240;
  const columns = {
    className: cn("-mx-4", twoColumns && "grid grid-flow-col grid-cols-2 gap-x-2"),
    style: twoColumns ? { gridTemplateRows: `repeat(${rowsInTwoColumns(set)}, auto)` } : {},
  };

  return (
    <div
      ref={scroller}
      data-ride-scroller=""
      className={cn(
        "relative flex min-w-0 flex-1 flex-col overflow-y-auto scroll-pb-44 px-10 snug:px-14 grand:px-22",
        "transition-opacity duration-140 ease-settle group-has-data-finding/list-stage:not-hover:not-focus-within:opacity-50",
      )}
      style={{ scrollPaddingTop: headStays ? edges.headHeight : 0 }}
    >
      <div
        data-slot={headStays ? "stage-head" : undefined}
        className={cn(
          "w-full max-w-310 shrink-0",
          headStays && [coversCardsClassName, "sticky top-0 z-10"],
        )}
      >
        <div
          className={cn(
            "relative -mx-4 grid content-start gap-x-2 *:px-4",
            twoColumns ? "grid-cols-2" : "grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
            isTall ? "min-h-55.5 pt-20" : "min-h-43.5 pt-14",
          )}
        >
          <div className={cn("flex flex-col gap-1.5", state === "locked" && "col-span-2 mr-32")}>
            <p className="flex flex-wrap gap-x-3.5 text-ui-sm text-muted-foreground grand:text-ui-md">
              {state === "locked" ? (
                <span className="flex gap-2">
                  <LockIcon className="mt-0.5 size-4 shrink-0" />
                  <span>{countSetWords(set)} with the Thailand Pass</span>
                </span>
              ) : (
                <span>{countSetWords(set)}</span>
              )}
              {set.hasPreviewAudio && (state === "ready" || isWaiting) && <span>AI voice</span>}
              <span aria-live="polite">{playAll.message}</span>
              <SaidLine playAll={playAll} />
            </p>
            <h2 className="text-ui-xl font-medium text-balance grand:text-ui-xl-wide">
              {set.title}
            </h2>
          </div>
          <div
            className={cn(
              hasPicture(set.id) && (isTall ? "mr-44" : "mr-32"),
              state === "locked" && "hidden",
            )}
          >
            {(state === "ready" || isWaiting || state === "failed") && (
              <Hint
                set={set}
                line={hint}
                state={state}
                hasSound={playAll.canPlay}
                className="text-ui-md grand:text-ui-lead"
              />
            )}
            {(state === "ready" || isWaiting) && <ReadingLink set={set} />}
          </div>
          {(isWaiting || (state === "ready" && playAll.canPlay)) && (
            <div
              className={cn(
                "col-span-2 pt-1.5 pb-3.5",
                hasPicture(set.id) && (isTall ? "mr-44" : "mr-32"),
              )}
            >
              <SetNote set={set} />
            </div>
          )}
          {hasPicture(set.id) && (
            <TopicPicture
              topic={set.id}
              drawing="large"
              className={cn(
                "absolute right-4 px-0!",
                isTall ? "top-13.5 size-40 rounded-[40px]" : "top-7.5 size-28 rounded-[28px]",
              )}
            />
          )}
        </div>
        <Fade edge="top" isOn={headStays && !edges.isAtTop} />
      </div>

      <div ref={page} className="@container w-full max-w-310 flex-1">
        {state === "ready" ? (
          <WordRows
            set={set}
            cards={words.cards}
            pictures={pictures}
            isLate={words.isLate}
            playAll={playAll}
            onHeard={onHeard}
            audio={audio}
            voice={voice}
            motion={motion}
            isStill={isStill}
            hasTwoColumns={twoColumns}
            {...columns}
          />
        ) : (
          <ul aria-label={wordsTitle} {...columns}>
            {set.words.map((word, index) =>
              isWaiting ? (
                <WaitingWordRow key={word.id} {...word} index={index} />
              ) : (
                <li
                  key={word.id}
                  data-slot="text-word-row"
                  className={cn(
                    "flex min-h-11 items-center px-4 py-2 text-ui-lead",
                    state !== "failed" && "text-muted-foreground",
                  )}
                >
                  {word.meaning}
                </li>
              ),
            )}
          </ul>
        )}
        {state === "ready" && (
          <NotOrQuestion
            set={set}
            playAll={playAll}
            audio={audio}
            voice={voice}
            motion={motion}
            className="-mx-4 mt-5 mb-8"
          />
        )}
        {hasPrices && (state === "ready" || isWaiting) && (
          <div data-slot="ways-on" className="-mx-4 grid grid-cols-2 gap-x-2 pt-2.5 pb-8">
            <div className="@container col-start-2">
              <PricesRow
                access={access}
                list={wordsOf(set.id)}
                search={{ set: set.id, ...originSearch(from) }}
                focusReturn={focusReturn}
                onStage
              />
            </div>
          </div>
        )}
      </div>

      <div
        data-slot="screen-footer"
        className={cn(
          coversCardsClassName,
          "sticky bottom-0 z-10 w-full max-w-310 shrink-0 pt-1 pb-8",
        )}
      >
        <Fade edge="bottom" isOn={!edges.isAtEnd} />
        <div className="-mx-4 grid min-h-18.5 grid-cols-2 items-center gap-x-2">
          <div className="flex items-center gap-3.5 pl-4">
            {state === "locked" ? (
              <Act>
                <Link
                  to="/plans"
                  search={{ set: set.id }}
                  ref={(element) => focusReturn.returnFocus(passOpener, element)}
                  onClick={() => focusReturn.opened(passOpener)}
                  aria-keyshortcuts="Enter"
                  className={actClassName}
                >
                  {seePass}
                </Link>
              </Act>
            ) : state === "failed" ? (
              <Act>
                <button
                  type="button"
                  aria-keyshortcuts="Enter"
                  onClick={retry}
                  className={actClassName}
                >
                  Try again
                </button>
              </Act>
            ) : (
              hasPlayAll && (
                <Act isWaiting={isWaiting}>
                  <div className="relative shrink-0">
                    {!isWaiting && (
                      <EnglishFirstSwitch setting={englishFirst} className="focus:max-w-none" />
                    )}
                    <PlayAllButton
                      ref={act}
                      isOn={isOn}
                      isWaiting={isWaiting}
                      onToggle={playAll.toggle}
                      shortcut="Enter"
                      className="h-16 min-w-41 gap-2 pr-9 pl-7.5 text-ui-lead-lg"
                    />
                  </div>
                </Act>
              )
            )}
          </div>
          {(state === "ready" || isWaiting) && (
            <ClosingRow
              set={set}
              access={access}
              from={from}
              focusReturn={focusReturn}
              className="col-start-2"
            />
          )}
        </div>
      </div>
    </div>
  );
}

const actClassName =
  "flex h-16 shrink-0 items-center rounded-full bg-primary px-10 text-ui-lead-lg font-medium whitespace-nowrap text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-98 motion-reduce:active:scale-100";

interface ActProps {
  isWaiting?: boolean;
  children: ReactNode;
}

/** The main button of the stage and the key that presses it. */
function Act({ isWaiting = false, children }: ActProps) {
  return (
    <>
      {children}
      <span className={isWaiting ? "invisible" : undefined}>
        <span className="group-has-data-finding/list-stage:invisible">
          <KeyHint>Enter</KeyHint>
        </span>
      </span>
    </>
  );
}

interface FadeProps {
  edge: "top" | "bottom";
  isOn: boolean;
}

/** Softens the edge behind which words are hidden. It is not there while nothing is. */
function Fade({ edge, isOn }: FadeProps) {
  if (!isOn) return null;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -inset-x-4 to-background from-transparent",
        edge === "top" ? "top-full h-6 bg-linear-to-t" : "bottom-full bg-linear-to-b",
      )}
      style={edge === "bottom" ? { height: stageFade } : undefined}
    />
  );
}

interface ScrollEdges {
  readonly isAtTop: boolean;
  readonly isAtEnd: boolean;
  /** How much of the stage the title covers, in px. A row that takes the focus stops under it. */
  readonly headHeight: number;
}

/**
 * What of the words `scroller` shows. It looks again when `content` changes. The parts of the page say how long
 * it is, because rows that slide would make it longer for a moment.
 */
function useScrollEdges(scroller: RefObject<HTMLElement | null>, content: unknown): ScrollEdges {
  const [edges, setEdges] = useState<ScrollEdges>({
    isAtTop: true,
    isAtEnd: true,
    headHeight: 0,
  });
  useLayoutEffect(() => {
    const { current: element } = scroller;
    if (element === null) return;
    const look = () => {
      const isAtTop = element.scrollTop < 1;
      const length = [...element.children].reduce(
        (sum, part) => sum + part.getBoundingClientRect().height,
        0,
      );
      const isAtEnd = element.scrollTop + element.clientHeight >= length - 1;
      const headHeight = element.querySelector("[data-slot=stage-head]")?.clientHeight ?? 0;
      setEdges((last) =>
        last.isAtTop === isAtTop && last.isAtEnd === isAtEnd && last.headHeight === headHeight
          ? last
          : { isAtTop, isAtEnd, headHeight },
      );
    };
    look();
    const size = new ResizeObserver(look);
    for (const part of [element, ...element.children]) size.observe(part);
    element.addEventListener("scroll", look, { passive: true });
    return () => {
      size.disconnect();
      element.removeEventListener("scroll", look);
    };
  }, [content, scroller]);
  return edges;
}

/**
 * Up and Down on the stage. They move the focus to the word above or below and play it. A held key only
 * moves, and the word it lands on plays when the key comes up. During Play all the focus stays on Stop, and
 * Play all goes on from the word they choose. They start from the word that had the focus, was clicked or
 * played last. Before that, and after all words have played, they start at the first or the last word.
 */
function useWordKeys(
  page: RefObject<HTMLElement | null>,
  stop: RefObject<HTMLElement | null>,
  { state: { at, hasEnded }, goTo, aimAt, showRow, onHeard }: PlayAllHere,
  isReady: boolean,
): WordKeys {
  const [isStill, setIsStill] = useState(false);
  const last = useRef<number>(undefined);
  const land = useRef<() => void>(undefined);
  const playsAt = at?.index;
  useLayoutEffect(() => {
    if (playsAt !== undefined) last.current = playsAt;
    else if (hasEnded) last.current = undefined;
  }, [hasEnded, playsAt]);

  const move = (step: 1 | -1, isHeld: boolean) => {
    const buttons = rowsOf(page.current).map((row) => row.querySelector("button"));
    const start = last.current ?? (step === 1 ? -1 : buttons.length);
    let index = start + step;
    while (buttons[index] === null) index += step;
    const button = buttons[index];
    if (button === undefined || button === null) return;
    last.current = index;
    setIsStill(true);
    if (at === undefined) button.focus();
    else {
      stop.current?.focus({ preventScroll: true });
      showRow(index);
      aimAt(index);
    }
    const plays = at === undefined ? () => button.click() : () => goTo(index);
    land.current = isHeld ? plays : undefined;
    if (!isHeld) plays();
  };
  useStageKeys(
    isReady ? { ArrowDown: () => move(1, false), ArrowUp: () => move(-1, false) } : {},
    () => document.querySelector("[data-open]:focus") === null,
    { ArrowDown: () => move(1, true), ArrowUp: () => move(-1, true) },
  );

  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    const comeDown = () => {
      land.current?.();
      land.current = undefined;
    };
    const remember = ({ target }: Event) => {
      const row = target instanceof Element ? target.closest('[data-slot="word-row"]') : null;
      const index = rowsOf(page.current).findIndex((one) => one === row);
      if (index >= 0) last.current = index;
      return index >= 0;
    };
    window.addEventListener(
      "keyup",
      ({ key }) => {
        if (key === "ArrowDown" || key === "ArrowUp") comeDown();
      },
      { signal },
    );
    window.addEventListener("blur", comeDown, { signal });
    window.addEventListener("pointerdown", () => setIsStill(false), { signal });
    page.current?.addEventListener("focusin", remember, { signal });
    page.current?.addEventListener(
      "click",
      (event) => {
        const { activeElement } = document;
        if (
          remember(event) &&
          activeElement instanceof HTMLElement &&
          activeElement.matches("[data-open]")
        )
          activeElement.blur();
      },
      { signal },
    );
    return () => listening.abort();
  }, [page]);

  const heard = useCallback(() => {
    setIsStill(false);
    onHeard();
  }, [onHeard]);
  return { isStill, onHeard: heard };
}

interface WordKeys {
  /** Whether a key chose the word, so that its fill comes at once. Play all moves again after that word. */
  readonly isStill: boolean;
  readonly onHeard: () => void;
}
