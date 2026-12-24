import { phraseGate } from "@streetthai/content";
import { Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type RefObject } from "react";
import { formatCalendarDate } from "../../billing/use-entitlement.ts";
import { asTitle } from "../../lib/as-title.ts";
import { ListPane, ListRow, useRowSteps } from "../../stage/list-stage.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { ListAccess } from "./phrase-list.tsx";
import type { PhraseListItem } from "./phrase-rows.ts";

/** The heading over the phrases that need the Thailand Pass. */
export const passHeading = "With the Thailand Pass";

export interface PhrasesPaneProps {
  items: readonly PhraseListItem[];
  openId: string | undefined;
  /** The Learner's access, or `undefined` while the app does not know it: then no row has a lock. */
  access: ListAccess | undefined;
  memory: StageMemory;
  /** Whether the open phrase plays. */
  playing?: boolean;
  /** Plays or stops the open phrase, as a click on its own row does. */
  onReplay?: (() => void) | undefined;
  /** Keeps every row still, as while a payment runs. */
  waiting?: boolean;
}

/**
 * The phrases left of the stage. A click opens a phrase and plays it, and adds a step to Back. Up and
 * Down open the next one silently and replace the address. A locked phrase opens the Paywall. The HTML
 * of a page holds only the first rows, because every phrase page would otherwise carry the whole list;
 * all of them come, and the open one into sight, when the app runs.
 */
export function PhrasesPane({ items, ...pane }: PhrasesPaneProps) {
  const hydrated = useHydrated();
  return hydrated ? (
    <Pane key="all" items={items} {...pane} />
  ) : (
    <Pane key="first" items={items.slice(0, rowsInHtml)} {...pane} />
  );
}

/** How many rows stand in the HTML of a page. They fill a window 1280 px high before the app runs. */
export const rowsInHtml = 24;

function Pane({
  items,
  openId,
  access,
  memory,
  playing = false,
  onReplay,
  waiting = false,
}: PhrasesPaneProps) {
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const free = items.filter((item) => item.access === "free");
  const others = items.filter((item) => item.access !== "free");
  const place = usePlaceInList(heading, scroller);
  const isShut = access?.hasPaidAccess !== true && others.length > 0 && place !== "inside";
  const endedAt = access?.passEndedAt ?? null;
  const isLocked = (item: PhraseListItem) => phraseGate(item, access) === "locked";

  const step = useRowSteps(
    items,
    items.findIndex(({ id }) => id === openId),
    (item) => void navigate({ ...linkTo(item, isLocked(item)), replace: true }),
  );
  useStageKeys(waiting ? {} : { ArrowDown: () => step(1), ArrowUp: () => step(-1) });

  const row = (item: PhraseListItem) => {
    const open = item.id === openId;
    const locked = isLocked(item);
    return (
      <ListRow
        key={item.id}
        link={linkTo(item, locked)}
        title={asTitle(item.meaning)}
        open={open}
        locked={locked}
        playsThai={!locked && !waiting}
        playing={open && playing}
        onOpen={(event) => {
          if (waiting || (open && onReplay !== undefined)) {
            event.preventDefault();
            if (!waiting) onReplay?.();
            return;
          }
          if (!locked) memory.playNext(item.id);
        }}
      />
    );
  };

  return (
    <ListPane
      title="Phrases"
      openId={openId}
      memory={memory}
      scroller={scroller}
      fades={!isShut || place === "below"}
      notice={
        endedAt === null ? undefined : (
          <div className="flex min-h-11 items-center justify-between gap-2">
            <p className="max-w-46 text-ui-sm snug:text-ui-note grand:max-w-none">
              Your Thailand Pass ended on {formatCalendarDate(endedAt)}
            </p>
            <Link
              to="/plans"
              className="flex min-h-11 items-center text-ui-note font-medium underline underline-offset-4"
            >
              Extend
            </Link>
          </div>
        )
      }
      foot={
        isShut ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => heading.current?.scrollIntoView({ block: "start", behavior: "smooth" })}
            className="absolute right-0 bottom-0 left-5 flex h-11 items-center justify-between bg-background px-3.5 pb-1.5 text-ui-sm text-muted-foreground snug:h-14 grand:text-ui-md"
          >
            <span className="flex gap-2">
              <span className="font-medium">{passHeading}</span>
              {others.length}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 10l5 5 5-5" />
            </svg>
          </button>
        ) : undefined
      }
    >
      {free.map(row)}
      {others.length > 0 && (
        <h2
          ref={heading}
          className="shrink-0 px-3.5 pt-5 pb-2 text-ui-sm font-medium text-muted-foreground grand:text-ui-md"
        >
          {passHeading}
        </h2>
      )}
      {others.map(row)}
    </ListPane>
  );
}

function linkTo({ id }: PhraseListItem, locked: boolean) {
  return locked
    ? ({ to: "/plans", search: { phrase: id } } as const)
    : ({ to: "/phrases/$id", params: { id } } as const);
}

type PlaceInList = "inside" | "edge" | "below";

/** The share of the heading, with its space above, that has to be in sight for its words to be read. */
const textShown = 0.7;

function usePlaceInList(
  target: RefObject<HTMLElement | null>,
  scroller: RefObject<HTMLElement | null>,
): PlaceInList {
  const [place, setPlace] = useState<PlaceInList>("inside");
  useEffect(() => {
    if (target.current === null) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry === undefined) return;
        const { isIntersecting, intersectionRatio, boundingClientRect, rootBounds } = entry;
        const isPastTop = boundingClientRect.top <= (rootBounds?.top ?? 0);
        if (intersectionRatio >= textShown || isPastTop) setPlace("inside");
        else setPlace(isIntersecting ? "edge" : "below");
      },
      { root: scroller.current, rootMargin: "0px 0px -56px 0px", threshold: [0, textShown] },
    );
    observer.observe(target.current);
    return () => observer.disconnect();
  }, [scroller, target]);
  return place;
}
