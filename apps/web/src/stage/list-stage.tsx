import { Link, type LinkProps } from "@tanstack/react-router";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { LockIcon } from "../components/lock-icon.tsx";
import { cn } from "../lib/utils.ts";
import type { StageMemory } from "./stage-memory.ts";

export interface ListStageProps {
  list: ReactNode;
  children: ReactNode;
}

/**
 * The desktop frame of Phrases, an open dish and Settings: a list with its own scroll, and the stage. While the
 * list shows what the Learner looked for, the stage steps back, because it is not the result.
 */
export function ListStage({ list, children }: ListStageProps) {
  return (
    <main className="group/list-stage flex h-dvh bg-background text-foreground">
      {list}
      {children}
    </main>
  );
}

export interface ListPaneProps {
  /** Names the list, and what its scroll position is remembered under. */
  title: string;
  /** Sets the title smaller, for the name of one Topic. */
  smallTitle?: boolean;
  /** What stands left of the title, such as a way back. */
  back?: ReactNode;
  /** What stands right of the title, such as the key that goes back. */
  hint?: ReactNode;
  /** What stays between the title and the rows, such as a field. The rows fade out under it. */
  field?: ReactNode;
  /** A picture between the field and the rows. */
  picture?: ReactNode;
  /** One quiet line under the title. */
  notice?: ReactNode;
  /** One sentence under the title that says what the list is for. A very low window has no room for it. */
  purpose?: string;
  /** The id of the open row. It scrolls into view and takes the focus from a row, the rail or nowhere. */
  openId: string | undefined;
  memory: StageMemory;
  scroller?: RefObject<HTMLDivElement | null>;
  /** Whether a row that has the focus keeps it, and its place, when the open row stands in the list too. */
  keepsFocus?: boolean;
  children: ReactNode;
}

/**
 * The list left of a stage. It is one stop for Tab: the open row, which the arrow keys move. An open row
 * far out of sight comes to the middle, unless the Learner comes back from a list that opened over this one
 * (`leftList`). Every link and key that opens a row or another list needs
 * `resetScroll: false`, because the router would put back the scroll from before. What does not fit fades out at the bottom edge.
 */
export function ListPane({
  title,
  smallTitle = false,
  back,
  hint,
  field,
  picture,
  notice,
  purpose,
  openId,
  memory,
  scroller,
  keepsFocus = false,
  children,
}: ListPaneProps) {
  const own = useRef<HTMLDivElement>(null);
  const list = scroller ?? own;
  const [isAtEnd, setIsAtEnd] = useState(false);
  const [isAtTop, setIsAtTop] = useState(true);

  useLayoutEffect(() => {
    const element = list.current;
    if (element === null) return;
    element.scrollTop = memory.scrolled.get(title) ?? 0;
    const remember = () => {
      memory.scrolled.set(title, element.scrollTop);
      setIsAtEnd(endsInSight(element));
      setIsAtTop(element.scrollTop < 1);
    };
    element.addEventListener("scroll", remember);
    return () => element.removeEventListener("scroll", remember);
  }, [list, memory, title]);

  useLayoutEffect(() => {
    const element = list.current;
    if (element === null) return;
    const look = () => setIsAtEnd(endsInSight(element));
    look();
    const size = new ResizeObserver(look);
    for (const part of [element, ...element.children]) size.observe(part);
    return () => size.disconnect();
  }, [list, children]);

  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>("[data-open]");
    if (row === undefined || row === null) return;
    if (keepsFocus && list.current?.contains(document.activeElement) === true) return;
    if (memory.leftList === undefined) {
      row.scrollIntoView({ block: isFarOff(row, list.current) ? "center" : "nearest" });
    }
    if (takesFocus(document.activeElement, list.current)) row.focus({ preventScroll: true });
  }, [list, memory, openId, keepsFocus]);

  return (
    <div className="relative flex w-70 shrink-0 flex-col pl-5 snug:w-80.5 roomy:w-84 grand:w-96">
      <div className="flex min-h-20 shrink-0 items-start px-3.5 pt-5">
        <div
          className={cn(
            "flex min-h-11 items-center gap-1",
            back !== undefined && "-ml-3.5 [&>a]:-outline-offset-2",
          )}
        >
          {back}
          <h1
            className={
              smallTitle ? "text-ui-lead-lg font-medium text-balance" : "text-ui-xl font-medium"
            }
          >
            {title}
          </h1>
          {hint !== undefined && <span className="ml-2.5">{hint}</span>}
        </div>
      </div>
      {purpose !== undefined && (
        <p className="-mt-3 shrink-0 px-3.5 pb-3 text-ui-sm text-pretty text-muted-foreground [@media(max-height:30rem)]:hidden">
          {purpose}
        </p>
      )}
      {field !== undefined && field !== false && (
        <div
          className={cn(
            "relative z-10 mb-3 shrink-0",
            !isAtTop &&
              "after:pointer-events-none after:absolute after:inset-x-0 after:top-[calc(100%+0.5rem)] after:h-6 after:bg-linear-to-t after:from-transparent after:to-background",
          )}
        >
          {field}
        </div>
      )}
      {picture !== undefined && picture !== false && <div className="shrink-0">{picture}</div>}
      {notice !== undefined && <div className="shrink-0 px-3.5 pb-3.5">{notice}</div>}
      <div
        ref={list}
        data-scroll-restoration-id={title}
        className="-mx-1 -mt-1 flex min-h-0 flex-1 scroll-pt-1 scroll-pb-16 flex-col overflow-y-auto overscroll-contain [overflow-anchor:none] px-1 pt-1 pb-9"
      >
        {children}
      </div>
      {!isAtEnd && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-5 h-16 bg-linear-to-b from-transparent to-background"
        />
      )}
    </div>
  );
}

function endsInSight({ scrollTop, clientHeight, scrollHeight }: Element): boolean {
  return scrollTop + clientHeight >= scrollHeight - 1;
}

function isFarOff(row: Element, list: Element | null): boolean {
  if (list === null) return false;
  const { top, bottom, height } = row.getBoundingClientRect();
  const edges = list.getBoundingClientRect();
  return top > edges.bottom + height || bottom < edges.top - height;
}

export interface ListRowProps {
  /** Where the row goes. */
  link: LinkProps;
  title: string;
  /** How the title looks once it carries a mark, and the words that a screen reader says for the mark. */
  marked?: MarkedTitle | undefined;
  /** A quiet second line. */
  detail?: string | undefined;
  /** The picture before the title of a Topic. */
  picture?: ReactNode;
  /** The strokes under the title of a Topic. */
  tune?: ReactNode;
  /** How many phrases a Topic has, and how a screen reader says it. */
  count?: RowCount;
  open: boolean;
  /** Whether Tab stops at the row, which is the open one unless said otherwise. */
  tabStop?: boolean;
  /**
   * Whether Enter on the open row belongs to the stage, as Space and the arrows do. Without it, and on any
   * other row, Enter opens the row.
   */
  takesStageKeys?: boolean;
  /** Ends a title that does not fit in an ellipsis, as for an email address. */
  oneLine?: boolean;
  locked?: boolean;
  /** Sets the words of a Topic as quiet as those of a locked one. */
  quiet?: boolean;
  /** The open row's ball hops while its line plays. */
  playing?: boolean;
  /** Whether opening the row plays Thai. */
  playsThai?: boolean;
  /** Hears a plain click. One with Cmd, Ctrl, Shift or Alt belongs to the browser. */
  onOpen?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export interface MarkedTitle {
  readonly title: ReactNode;
  /** Left out when the row says it elsewhere. */
  readonly words: string | undefined;
}

export interface RowCount {
  /** Left out when the row says it elsewhere. */
  readonly number: number | undefined;
  readonly words: string;
}

/** The size, words, hover and focus ring of a row in a `ListPane`. */
export const listStageRowClassName = "stage-list-row";

/** One row of a `ListPane`. */
export function ListRow({
  link,
  title,
  marked,
  detail,
  picture,
  tune,
  count,
  open,
  tabStop = open,
  takesStageKeys = true,
  oneLine = false,
  locked = false,
  quiet = false,
  playing = false,
  playsThai = false,
  onOpen,
}: ListRowProps) {
  const state = [locked && "locked", open && "open"].filter((word) => word !== false);
  const isTopic = count !== undefined;
  return (
    <Link
      {...link}
      resetScroll={false}
      activeProps={{}}
      aria-label={[title, marked?.words, count?.words, detail, ...state]
        .filter((part) => part !== undefined)
        .join(", ")}
      aria-current={open ? "true" : undefined}
      aria-keyshortcuts={takesStageKeys ? "ArrowUp ArrowDown" : undefined}
      tabIndex={tabStop ? 0 : -1}
      data-stage-keys={takesStageKeys && open ? "" : undefined}
      data-open={open ? "" : undefined}
      data-practice={playsThai ? "" : undefined}
      onClick={(event) => {
        if (isPlainClick(event)) onOpen?.(event);
      }}
      className={cn(
        listStageRowClassName,
        open &&
          "bg-tab-pill hover:bg-tab-pill dark:hover:bg-tab-pill forced-colors:outline-1 forced-colors:focus-visible:outline-2",
        open && !isTopic && "font-medium",
        (quiet || (locked && !open)) && "text-muted-foreground",
        isTopic && "topic-list-row",
      )}
    >
      {picture}
      <span className="row-words">
        {oneLine ? (
          <span className="truncate">{title}</span>
        ) : marked === undefined ? (
          title
        ) : (
          <span>{marked.title}</span>
        )}
        {tune}
        {detail !== undefined && (
          <span className="text-ui-sm text-muted-foreground grand:text-ui-md grand:leading-5">
            {detail}
          </span>
        )}
      </span>
      {count?.number !== undefined && <RowNumber>{count.number}</RowNumber>}
      <span className={cn("row-end", isTopic && "justify-center")}>
        {locked ? (
          <LockIcon className="size-4 text-muted-foreground" />
        ) : (
          open && (
            <span
              data-slot="row-ball"
              className={cn(
                "size-2.5 rounded-full bg-foreground",
                playing && "motion-safe:animate-row-hop",
              )}
            />
          )
        )}
      </span>
    </Link>
  );
}

export interface RowNumberProps {
  children: number;
}

/** The count at the end of a row. The counts of a list end on one line. */
export function RowNumber({ children }: RowNumberProps) {
  return <span className="stage-list-row-number">{children}</span>;
}

/** Whether a click opens a link here, and not in a new tab or window. */
export function isPlainClick(event: MouseEvent): boolean {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}

/** Calls `open` with the row `step` away from the open one, and stops at both ends. */
export function useRowSteps<Row>(
  rows: readonly Row[],
  openIndex: number,
  open: (row: Row) => void,
): (step: number) => void {
  return useCallback(
    (step) => {
      const next = rows[openIndex + step];
      if (next !== undefined && openIndex + step >= 0) open(next);
    },
    [open, openIndex, rows],
  );
}

/**
 * Give it to `useStageKeys` as `takes` in a list where Enter goes on from the row of the open phrase, as Down
 * does. Any other row, link or button keeps its Enter, and so does a click that a screen reader sends.
 */
export function takesEnterOnOpenRow(key: string): boolean {
  return key !== "Enter" || document.activeElement?.matches(openRow) === true;
}

const openRow = `.${listStageRowClassName}[data-open]`;

/**
 * Whether a list may take the focus from `active`. A page that has just loaded keeps its focus where it
 * is, so no focus ring shows on arrival.
 */
export function takesFocus(active: Element | null, list: HTMLElement | null): boolean {
  if (active === null || active === document.body) return navigator.userActivation.hasBeenActive;
  return list?.contains(active) === true || active.closest("nav") !== null;
}
