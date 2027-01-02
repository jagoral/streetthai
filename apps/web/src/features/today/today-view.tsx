import { Link } from "@tanstack/react-router";
import { useEffect, useEffectEvent, type ReactNode } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { Place, type PlacePicture, type PlaceView } from "../daily-talk/place.tsx";
import { answerEdge } from "../daily-talk/talk-classes.ts";
import { groundClassNames, type TalkPlaceName } from "../daily-talk/talk-screen.tsx";
import type { DiaryEntry } from "../days/diary-entry.ts";
import { DayPicture } from "../my-days/day-picture.tsx";
import { wayToEntry } from "../my-days/diary-links.ts";
import { WayToSettings } from "../three-places/place-parts.tsx";
import { ErrandCard } from "./errand-card.tsx";
import type { TodayButton, TodayShown } from "./today-state.ts";

export interface TodayViewProps {
  /** Missing while the phone reads what it has. Then nothing can be started. */
  shown?: TodayShown | undefined;
  picture: PlacePicture;
  view: PlaceView;
  ground: TalkPlaceName;
  entries?: readonly DiaryEntry[];
  /** The recordings of the last talk did not come. */
  isSoundMissing?: boolean;
  onStart?: (button: TodayButton) => void;
}

/**
 * *Today*: one picture, one question, and one button. The large button is the same element before and after the words
 * are there, so a tap on what one sees is never lost.
 */
export function TodayView({
  shown,
  picture,
  view,
  ground,
  entries = [],
  isSoundMissing = false,
  onStart,
}: TodayViewProps) {
  const start = (button: TodayButton | undefined) => button !== undefined && onStart?.(button);
  const press = useEffectEvent(({ key, target }: KeyboardEvent) => {
    if (key === "Enter" && isOnPage(target)) start(shown?.large);
  });
  useEffect(() => {
    const listening = new AbortController();
    window.addEventListener("keydown", press, { signal: listening.signal });
    return () => listening.abort();
  }, []);
  const { gecko, lead, said, note, told, held, errand } = shown ?? {};
  const isMore = shown?.large.words === "One more talk now";
  const pictureHeight =
    errand !== undefined
      ? heights.errand
      : gecko !== undefined
        ? heights.gecko
        : note !== undefined
          ? heights.manyWords
          : heights.usual;
  return (
    <main
      data-slot="today"
      data-state={shown?.is ?? "loading"}
      data-ground={ground}
      aria-busy={shown === undefined}
      className={cn(
        "flex min-h-dvh flex-col bg-background pb-(--tab-clear) text-foreground wrap-anywhere lg:grid lg:grid-cols-[minmax(0,740fr)_minmax(0,604fr)] lg:pb-0",
        groundClassNames[ground],
      )}
    >
      <div
        className={cn("relative flex shrink-0 flex-col lg:sticky lg:top-0 lg:h-dvh", pictureHeight)}
      >
        <Place picture={picture} view={{ ...view, height: wholeHeight }} isMovable>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            disabled={shown === undefined}
            onClick={() => start(shown?.large)}
            className="absolute inset-0 touch-control"
          />
          {shown?.pill !== undefined && (
            <p className="absolute top-[max(14px,env(safe-area-inset-top,0px))] left-[max(16px,env(safe-area-inset-left,0px))] max-w-[calc(100%-5.5rem)] rounded-2xl bg-card px-3.5 py-2 text-ui-sm font-medium text-card-foreground">
              {shown.pill}
            </p>
          )}
        </Place>
        <WayToSettings
          from="Today"
          className="absolute top-[max(14px,env(safe-area-inset-top,0px))] right-[max(16px,env(safe-area-inset-right,0px))] z-10 bg-card text-card-foreground"
        />
      </div>
      {gecko !== undefined && (
        <p className="relative z-10 mx-3 -mt-10 animate-meaning-in rounded-3xl bg-card px-4.5 py-4 text-ui-lead text-card-foreground lg:fixed lg:bottom-8 lg:left-24 lg:mx-8 lg:mt-0 lg:max-w-[calc((100vw-6rem)*0.55-4rem)]">
          <span className="sr-only">The gecko says: </span>
          {gecko}
        </p>
      )}
      <div className="flex flex-1 flex-col pr-[max(24px,env(safe-area-inset-right,0px))] pl-[max(24px,env(safe-area-inset-left,0px))] lg:my-auto lg:w-full lg:max-w-124 lg:flex-none lg:px-12 lg:py-10">
        <div className={"flex-1 pt-6 pb-5 compact:pt-5 compact:pb-3 lg:flex-none lg:pt-0"}>
          {lead !== undefined && (
            <p className="text-ui-lead text-balance text-muted-foreground">{lead}</p>
          )}
          {said !== undefined && <p className="text-ui-lead font-medium text-balance">{said}</p>}
          <h1 tabIndex={-1} className={cn(questionClassName, lead !== undefined && "mt-2")}>
            {shown === undefined ? <Waiting /> : shown.question}
          </h1>
          {held !== undefined && (
            <WayIn entry={held} entries={entries} className={wordLinkClassName}>
              See it in My days
            </WayIn>
          )}
          {note !== undefined && (
            <p className="mt-3 text-ui-lead text-pretty text-muted-foreground">{note}</p>
          )}
          {isSoundMissing && (
            <p role="status" className="mt-3 text-ui-note text-balance">
              The sounds of this talk are missing. They load when you are online.
            </p>
          )}
        </div>
        <div data-slot="today-foot" className="grid shrink-0 gap-2.5 pb-4">
          {errand !== undefined && <ErrandCard {...errand} />}
          {told !== undefined && (
            <WayIn
              entry={told}
              entries={entries}
              className="flex min-h-14 items-center gap-3.5 rounded-2xl touch-control transition-[scale] duration-120 ease-settle active:scale-98 motion-reduce:active:scale-100"
            >
              <DayPicture name={told.picture} travels={told.id} className="size-14 rounded-2xl" />
              <span className="min-w-0 flex-1">
                <span className="block text-ui-lead font-medium">{told.english}</span>
                <span className="block text-ui-sm text-muted-foreground">Now in My days</span>
              </span>
              <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />
            </WayIn>
          )}
          <button
            type="button"
            data-slot="today-start"
            disabled={shown === undefined}
            onClick={() => start(shown?.large)}
            className={cn(
              actionClassName,
              "relative",
              shown === undefined
                ? "bg-muted text-muted-foreground"
                : isMore
                  ? cn(answerEdge, "bg-card text-card-foreground")
                  : "bg-primary text-primary-foreground",
            )}
          >
            {shown?.large.words ?? "Start"}
            {shown !== undefined && (
              <kbd
                aria-hidden="true"
                className="absolute right-5 hidden rounded-md bg-current/15 px-1.5 font-sans text-ui-sm lg:block"
              >
                Enter
              </kbd>
            )}
          </button>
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
  if (buttons === undefined) {
    return (
      <div aria-hidden="true" className={rowOfSmall}>
        <span className="min-h-12 rounded-full bg-muted" />
        <span className="min-h-12 rounded-full bg-muted" />
      </div>
    );
  }
  if (buttons.length === 0) return null;
  return (
    <div className={rowOfSmall}>
      {buttons.map((button) => (
        <button
          key={button.words}
          type="button"
          aria-label={button.name}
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

interface WayInProps {
  entry: DiaryEntry;
  entries: readonly DiaryEntry[];
  className: string;
  children: ReactNode;
}

function WayIn({ entry, entries, className, children }: WayInProps) {
  return (
    <Link {...wayToEntry(entries, entry)} state={useHere("Today")} className={className}>
      {children}
    </Link>
  );
}

function Waiting() {
  return (
    <>
      <span className="sr-only">Today</span>
      <span aria-hidden="true" className="block h-5 w-[84%] rounded-full bg-muted" />
      <span aria-hidden="true" className="mt-3 block h-5 w-[58%] rounded-full bg-muted" />
    </>
  );
}

/** Whether Enter belongs to nobody else: no button, no link and no field has the focus. */
function isOnPage(target: EventTarget | null): boolean {
  return (
    !(target instanceof Element) || target.closest('button, a, input, [role="dialog"]') === null
  );
}

const wholeHeight = 844;

/** 330 px of 844, and 178 of 640. Large text makes the picture smaller first. */
const heights = {
  usual: "h-[clamp(6rem,calc(74.5dvh-18.7rem),50dvh)]",
  manyWords: "h-[clamp(6rem,calc(88dvh-25.8rem),50dvh)]",
  gecko: "h-[clamp(6rem,calc(51dvh-11rem),50dvh)]",
  errand: "h-[clamp(5rem,calc(60.8dvh-18.3rem),50dvh)]",
} as const;

const questionClassName =
  "text-[1.875rem]/[1.2] font-medium tracking-[-0.022em] text-balance outline-none compact:text-[1.625rem]/[1.2]";

const wordLinkClassName =
  "mt-1 inline-flex min-h-11 items-center text-ui-lead underline decoration-input underline-offset-5 touch-control";

const rowOfSmall = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2.5";
