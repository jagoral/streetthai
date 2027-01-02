import type { Minutes } from "@streetthai/talk";
import { useEffect, useEffectEvent, useState, type ReactNode, type RefObject } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { useTapBeforeApp } from "../../lib/early-tap.ts";
import { cn } from "../../lib/utils.ts";
import { answerEdge, groundClassNames, type TalkPlaceName } from "../daily-talk/talk-classes.ts";
import { SoundMissing } from "../talk-page/sound-missing.tsx";
import { WayToSettings } from "../three-places/place-parts.tsx";
import { anotherTalk } from "./another-talk.ts";
import { LengthChoice, LengthsToCome } from "./length-choice.tsx";
import type { FirstScene } from "./first-scene.ts";
import { heightOf, heights } from "./today-heights.ts";
import type { TodayButton, TodayShown } from "./today-state.ts";

export interface TodayViewProps {
  /** Missing while the phone reads what it has. Then nothing can be started. */
  shown?: TodayShown | undefined;
  /** What keeps the place of the words while they are missing. */
  waits?: FirstScene | undefined;
  /** The page from the server, which nobody can start from. */
  isFromServer?: boolean;
  /** Fills its place. */
  picture: ReactNode;
  /** Stands on the picture: the way to where its thing is kept. */
  onPicture?: ReactNode;
  /** In front of the Learner's own door, when nothing else is known. */
  ground?: TalkPlaceName | undefined;
  /** The way to the whole talk of today. */
  held?: ReactNode;
  /** What they take with them from today. */
  gain?: ReactNode;
  /** What stands over the button after a talk: the picture of today. */
  kept?: ReactNode;
  /** Something hangs on the tail of the gecko. His picture is higher then, and he speaks only after he has looked at it. */
  hasTrouble?: boolean;
  /** Something walks or stands on the floor under the gecko, so nothing may lie over it. */
  hasFloor?: boolean;
  /** The recordings of the last talk did not come. */
  isSoundMissing?: boolean;
  /** How many recordings the phone fetches for the next talks. A test reads it, to know when they are all stored. */
  recordingsAhead?: number | undefined;
  onStart?: (button: TodayButton) => void;
  /** The Learner chose how long a talk takes. */
  onLength?: (minutes: Minutes) => void;
  /** Whether Start was tapped while it could not begin yet. It lives as long as the page, and not as this view. */
  early: RefObject<boolean>;
}

/**
 * *Today*: one picture, one question, and one button. The large button is the same element before and after the words
 * are there. A tap on it before that waits, and begins the talk as soon as the phone has read what it has.
 */
export function TodayView({
  shown,
  waits,
  isFromServer = false,
  picture,
  onPicture,
  ground = "stairs",
  held,
  gain,
  kept,
  hasTrouble = false,
  hasFloor = false,
  isSoundMissing = false,
  recordingsAhead,
  onStart,
  onLength,
  early,
}: TodayViewProps) {
  const start = (button: TodayButton | undefined) => button !== undefined && onStart?.(button);
  const [length, setLength] = useState<Minutes>();
  const large = shown && {
    ...shown.large,
    ...(shown.asksLength && length !== undefined && { minutes: length }),
  };
  const choose = (minutes: Minutes) => {
    setLength(minutes);
    onLength?.(minutes);
  };
  const wait = () => {
    early.current = true;
  };
  const startButton = useTapBeforeApp(wait);
  const isReady = shown !== undefined && !isFromServer;
  const beginWaiting = useEffectEvent(() => {
    const isWanted = early.current && !document.hidden;
    early.current = false;
    if (isWanted && shown?.large.words !== anotherTalk) start(large);
  });
  useEffect(() => {
    if (isReady) beginWaiting();
  }, [isReady]);
  const press = useEffectEvent(({ key, target, defaultPrevented }: KeyboardEvent) => {
    if (key === "Enter" && !defaultPrevented && isOnPage(target)) start(large);
  });
  useEffect(() => {
    const listening = new AbortController();
    window.addEventListener("keydown", press, { signal: listening.signal });
    return () => listening.abort();
  }, []);
  const { gecko, lead, said, note, next } = shown ?? {};
  const isGain = shown?.gain !== undefined;
  const isGainOverFloor = isGain && hasFloor;
  const isDone = isGain || shown?.firstDone !== undefined;
  const isWhole = shown?.is === "done-whole-talk";
  const isMore = shown?.large.words === anotherTalk && shown.firstDone === undefined;
  const height = shown === undefined ? (waits?.height ?? "usual") : heightOf(shown, hasTrouble);
  return (
    <main
      data-slot="today"
      data-state={shown?.is ?? "loading"}
      data-ground={ground}
      data-waits={shown === undefined ? waits?.waits : undefined}
      data-recordings-ahead={recordingsAhead}
      aria-busy={shown === undefined}
      suppressHydrationWarning
      className={cn(
        "group/today flex min-h-dvh flex-col bg-background pb-(--tab-clear) text-foreground wrap-anywhere lg:grid lg:grid-cols-[minmax(0,740fr)_minmax(0,604fr)] lg:pb-0",
        groundClassNames[ground],
        isFromServer && "in-data-[today]:invisible",
      )}
    >
      <div
        data-slot="today-frame"
        suppressHydrationWarning
        className={cn(
          "relative flex shrink-0 flex-col lg:sticky lg:top-0 lg:h-dvh",
          heights[height],
        )}
      >
        {picture}
        <button
          type="button"
          data-slot="today-picture"
          tabIndex={-1}
          aria-hidden="true"
          disabled={shown === undefined}
          onClick={() => start(large)}
          className="absolute inset-0 touch-control"
        />
        {shown?.pill !== undefined && (
          <p className="absolute top-[max(14px,env(safe-area-inset-top,0px))] left-[max(16px,env(safe-area-inset-left,0px))] max-w-[calc(100%-5.5rem)] rounded-2xl bg-card px-3.5 py-2 text-ui-sm font-medium text-card-foreground">
            {shown.pill}
          </p>
        )}
        {onPicture}
        <WayToSettings
          from="Today"
          className="absolute top-[max(14px,env(safe-area-inset-top,0px))] right-[max(16px,env(safe-area-inset-right,0px))] z-10 bg-card text-card-foreground"
        />
      </div>
      {gecko !== undefined && (
        <p
          className={cn(
            "relative z-10 mx-3 -mt-10 animate-meaning-in rounded-3xl bg-card px-4.5 py-4 text-ui-lead text-card-foreground lg:fixed lg:bottom-8 lg:left-24 lg:mx-8 lg:mt-0 lg:max-w-[calc((100vw-6rem)*0.55-4rem)]",
            hasTrouble &&
              "motion-safe:[animation-delay:2400ms] motion-safe:[animation-fill-mode:backwards]",
            hasFloor && "-mt-2 py-3.5 compact:py-2 lg:top-8 lg:bottom-auto",
          )}
        >
          <span className="sr-only">The gecko says: </span>
          {gecko}
        </p>
      )}
      <div className="flex flex-1 flex-col pr-[max(24px,env(safe-area-inset-right,0px))] pl-[max(24px,env(safe-area-inset-left,0px))] lg:my-auto lg:w-full lg:max-w-124 lg:flex-none lg:px-12 lg:py-10">
        <div className={"flex-1 pt-6 pb-5 compact:pt-3 compact:pb-2.5 lg:flex-none lg:pt-0"}>
          {isGain && !isWhole && (
            <div className="grid gap-2.5 pb-5 compact:gap-2 compact:pb-3">
              <p className="text-ui-lead text-muted-foreground">
                Done for now.{shown.gain?.title !== undefined && ` ${shown.gain.title}:`}
              </p>
              {gain}
            </div>
          )}
          {lead !== undefined && (
            <p className="text-ui-lead text-balance text-muted-foreground">{lead}</p>
          )}
          {said !== undefined && <p className="text-ui-lead font-medium text-balance">{said}</p>}
          <h1
            tabIndex={-1}
            className={cn(
              questionClassName,
              lead !== undefined && "mt-2",
              isDone && "compact:mt-1 compact:text-[1.375rem]/[1.2]",
              isGainOverFloor && "text-[1.5rem]/[1.2] lg:text-[1.875rem]/[1.2]",
            )}
          >
            {shown === undefined ? (
              <span className="sr-only">Today</span>
            ) : (
              <span className={cn(isFromServer && "group-data-waits/today:sr-only")}>
                {shown.question}
              </span>
            )}
          </h1>
          {(shown === undefined || isFromServer) && <WordsToCome />}
          {held}
          {isWhole && isGain && (
            <div className="mt-4 grid gap-2 compact:mt-2.5">
              {shown.gain?.title !== undefined && (
                <p className="text-ui-lead text-muted-foreground">{shown.gain.title}:</p>
              )}
              {gain}
            </div>
          )}
          {next !== undefined && (
            <div className="mt-5 compact:mt-3">
              <p className="text-ui-lead text-muted-foreground">Next time:</p>
              <h2 className="text-ui-xl font-medium text-balance compact:text-ui-lg">
                {next.question}
              </h2>
              <p className="mt-1 text-ui-note text-pretty text-muted-foreground">{next.recap}</p>
            </div>
          )}
          {note !== undefined && (
            <p
              className={cn(
                "text-pretty text-muted-foreground",
                isGainOverFloor
                  ? "mt-1 text-ui-note compact:sr-only lg:mt-3 lg:text-ui-lead"
                  : "mt-3 text-ui-lead",
              )}
            >
              {note}
            </p>
          )}
          {isSoundMissing && <SoundMissing />}
        </div>
        <div
          data-slot="today-foot"
          className={cn("grid shrink-0 gap-2.5 pb-4", isGainOverFloor && "compact:pb-1")}
        >
          {kept !== undefined && (
            <div className={cn("empty:hidden", isGain && gecko !== undefined && "compact:hidden")}>
              {kept}
            </div>
          )}
          {(shown === undefined || isFromServer) && <LengthsToCome />}
          {large !== undefined && shown?.asksLength && (
            <LengthChoice chosen={large.minutes} onChoose={choose} />
          )}
          <button
            ref={startButton}
            type="button"
            data-slot="today-start"
            aria-disabled={shown === undefined}
            suppressHydrationWarning
            onClick={isReady ? () => start(large) : wait}
            className={cn(
              actionClassName,
              "relative",
              isMore
                ? cn(answerEdge, "bg-card text-card-foreground")
                : "bg-primary text-primary-foreground",
              (shown === undefined || isFromServer) && paleWhileWaiting,
            )}
          >
            <span data-slot="today-start-words" suppressHydrationWarning>
              {shown?.large.words ?? waits?.button ?? "Start"}
            </span>
            <kbd
              aria-hidden="true"
              className="absolute right-5 hidden rounded-md bg-current/15 px-1.5 font-sans text-ui-sm lg:block"
            >
              Enter
            </kbd>
          </button>
          {(shown === undefined || isFromServer) && (
            <span
              aria-hidden="true"
              className="hidden text-ui-note group-data-[waits~=under]/today:block"
            >
              &nbsp;
            </span>
          )}
          {shown?.between !== undefined && (
            <p className="text-center text-ui-note text-muted-foreground">{shown.between}</p>
          )}
          <SmallButtons buttons={shown?.small} onPress={start} />
        </div>
      </div>
    </main>
  );
}

interface SmallButtonsProps {
  buttons: readonly TodayButton[] | undefined;
  onPress: (button: TodayButton) => void;
}

function SmallButtons({ buttons, onPress }: SmallButtonsProps) {
  if (buttons === undefined || buttons.length === 0) return null;
  return (
    <div className={rowOfSmall}>
      {buttons.map((button) => (
        <button
          key={button.words}
          type="button"
          onClick={() => onPress(button)}
          className={cn(
            answerEdge,
            "min-h-12 rounded-full bg-card px-4 py-2 text-ui-md font-medium text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100",
          )}
        >
          {button.words}
        </button>
      ))}
    </div>
  );
}

/** Marks in the place of the words. `data-waits` of the page says which of them will come. */
function WordsToCome() {
  return (
    <div
      aria-hidden="true"
      data-slot="words-to-come"
      className="hidden group-data-waits/today:block motion-safe:animate-pulse"
    >
      <span className="hidden pb-3 group-data-[waits~=lead]/today:block">
        <span className={cn(mark, "h-3.5 w-[46%]")} />
      </span>
      <span className={cn(mark, "my-2 h-5 w-[88%]")} />
      <span className={cn(mark, "my-4 h-5 w-[62%]")} />
      <span className="hidden pt-2 group-data-[waits~=note]/today:block">
        <span className={cn(mark, "my-3 h-3.5 w-[78%]")} />
        <span className={cn(mark, "my-3 h-3.5 w-[40%]")} />
      </span>
    </div>
  );
}

const mark = "block rounded-full bg-foreground/12";

const paleWhileWaiting =
  "group-data-[waits~=more]/today:bg-card group-data-[waits~=more]/today:text-card-foreground group-data-[waits~=more]/today:shadow-[inset_0_0_0_1.5px_var(--answer-edge)]";

/** Whether Enter belongs to nobody else: no button, no link and no field has the focus. A length may have it. */
function isOnPage(target: EventTarget | null): boolean {
  return (
    !(target instanceof Element) ||
    target.closest('button, a, input:not([type="radio"]), [role="dialog"]') === null
  );
}

const questionClassName =
  "text-[1.875rem]/[1.2] font-medium tracking-[-0.022em] text-balance outline-none compact:text-[1.625rem]/[1.2]";

const rowOfSmall = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2.5";
