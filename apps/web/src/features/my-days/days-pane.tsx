import { Link, useRouteContext } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { ListPane, listStageRowClassName } from "../../stage/list-stage.tsx";
import { shortDate } from "../days/day-words.ts";
import { isDay, type DiaryEntry } from "../days/diary-entry.ts";
import type { DiaryPage, InAll, MonthOnPage, RowOnPage } from "../days/diary-page.ts";
import { asksToKeepCopy, copyWords } from "../days/diary-words.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { DayPicture } from "./day-picture.tsx";
import { daysLinkClassName } from "./days-classes.ts";
import { daysName, fromDays, keepCopyName, onlyHere } from "./days-words.ts";
import { wayToEntry } from "./diary-links.ts";
import { DayTile, entryName } from "./diary-row.tsx";
import { useWayToHear } from "./hear-month-link.tsx";
import { useWhatCounts, wayBehind } from "./in-all.tsx";
import { OpenCopyButton } from "./open-copy-button.tsx";
import type { DaysPage } from "./use-days-page.ts";

export interface DaysPaneProps {
  days: DaysPage | undefined;
  /** The id of the entry on the stage. */
  openId: string | undefined;
  onKeepCopy: () => void;
}

/** The diary as the list of a laptop: the months as buttons, then the same as on a phone, down to the copy. */
export function DaysPane({ days, openId, onKeepCopy }: DaysPaneProps) {
  const { stage } = useRouteContext({ from: "__root__" });
  const list = useRef<HTMLDivElement>(null);
  const rows = days?.page.state === "days" ? days.page.rows : noRows;
  const asks = days !== undefined && asksToKeepCopy(days.now, { isOnLaptop: true });
  return (
    <ListPane
      title={daysName}
      openId={openId}
      memory={stage}
      scroller={list}
      keepsFocus
      field={
        rows.length > 1 &&
        days !== undefined && <MonthButtons rows={rows} list={list} days={days} />
      }
      notice={
        asks && (
          <div className="flex items-center gap-2 text-ui-sm">
            <span className="min-w-0 flex-1">Only in this browser</span>
            <button type="button" onClick={onKeepCopy} className={keepClassName}>
              {keepCopyName}
            </button>
          </div>
        )
      }
    >
      {days !== undefined && (
        <PaneBody page={days.page} days={days} openId={openId} onKeepCopy={onKeepCopy} />
      )}
    </ListPane>
  );
}

interface MonthButtonsProps {
  rows: readonly RowOnPage[];
  list: RefObject<HTMLDivElement | null>;
  days: DaysPage;
}

/** They jump to a month and open it. The one in which the list stands is marked. */
function MonthButtons({ rows, list, days }: MonthButtonsProps) {
  const [current, setCurrent] = useState(rows[0]?.id);
  const goal = useRef<string>(undefined);

  useEffect(() => {
    const element = list.current;
    if (element === null) return;
    const look = () => setCurrent(monthInSight(element));
    look();
    element.addEventListener("scroll", look, { passive: true });
    return () => element.removeEventListener("scroll", look);
  }, [list, rows]);

  useEffect(() => {
    if (goal.current === undefined) return;
    partOf(list.current, goal.current)?.scrollIntoView({ block: "start" });
    goal.current = undefined;
  }, [list, rows]);

  return (
    <div className="-ml-1 flex gap-1 overflow-x-auto snug:gap-1.5 p-1 [scrollbar-width:none]">
      {rows.map((row) => (
        <button
          key={row.id}
          type="button"
          aria-current={row.id === current ? "true" : undefined}
          onClick={() => {
            if (isClosed(row)) {
              goal.current = row.id;
              days.toggle(row.id);
            } else partOf(list.current, row.id)?.scrollIntoView({ block: "start" });
          }}
          className={cn(
            daysLinkClassName,
            "min-h-11 shrink-0 rounded-full px-2.5 text-[0.875rem] snug:px-3.25",
            row.id === current && "bg-tab-pill",
          )}
        >
          {row.name}
        </button>
      ))}
    </div>
  );
}

interface PaneBodyProps {
  page: DiaryPage;
  days: DaysPage;
  openId: string | undefined;
  onKeepCopy: () => void;
}

function PaneBody({ page, days, openId, onKeepCopy }: PaneBodyProps) {
  const { now, today } = days;
  const rowProps = { entries: now.entries, openId, stopId: stopOf(page, openId) };
  if (page.state === "empty") return null;
  if (page.state === "came-along") return <InAllRows rows={page.inAll} />;
  if (page.state === "first-day") {
    return (
      <>
        <ul>
          <PaneRow entry={page.entry} {...rowProps} />
        </ul>
        <OpenCopyButton className={cn(keepClassName, "ml-3.5")} />
      </>
    );
  }
  const { top, rows, inAll } = page;
  return (
    <>
      {top !== undefined && (
        <PaneGroup title={top.words.replace(/:$/, "")}>
          <ul>
            <PaneRow entry={top.entry} {...rowProps} />
          </ul>
        </PaneGroup>
      )}
      {rows.map((row) => (
        <PaneMonth key={row.id} row={row} days={days} {...rowProps} />
      ))}
      <InAllRows rows={inAll} />
      <div className="px-3.5 pt-4 text-ui-sm">
        <p className="text-pretty">{onlyHere.laptop}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2.5">
          <button
            type="button"
            onClick={onKeepCopy}
            className={cn(daysLinkClassName, "-ml-1 min-h-11 rounded-full px-4 text-ui-note")}
          >
            {keepCopyName}
          </button>
          <span className="text-muted-foreground">
            {copyWords(now, { today, isOnLaptop: true })}
          </span>
        </div>
      </div>
    </>
  );
}

interface PaneMonthProps extends Omit<PaneRowProps, "entry"> {
  row: RowOnPage;
  days: DaysPage;
}

function PaneMonth({ row, days, ...rowProps }: PaneMonthProps) {
  const { opened, toggle } = days;
  const { id, name } = row;
  const isShut = isClosed(row);
  const canClose = opened.has(id);
  return (
    <PaneGroup
      id={id}
      title={name}
      {...((isShut || canClose) && { onToggle: () => toggle(id), isOpen: !isShut })}
      aside={row.kind === "month" && row.canBeHeard && <HearInPane month={row} />}
    >
      {isShut && (
        <ul className="grid grid-cols-4 gap-2 px-3.5 pb-1">
          {row.pictures.map((day) => (
            <DayTile key={day.id} day={day} entries={rowProps.entries} />
          ))}
        </ul>
      )}
      {row.kind === "month" && !isShut && (
        <ul>
          {row.entries.map((entry) => (
            <PaneRow key={entry.id} entry={entry} {...rowProps} />
          ))}
        </ul>
      )}
      {row.kind === "year" &&
        row.months.map((month) => (
          <PaneMonth key={month.id} row={month} days={days} {...rowProps} />
        ))}
      {!isShut && row.hidden > 0 && (
        <button type="button" onClick={() => toggle(id)} className={cn(keepClassName, "ml-3.5")}>
          {`All of ${name}`}
        </button>
      )}
    </PaneGroup>
  );
}

interface PaneGroupProps {
  id?: string;
  title: string;
  isOpen?: boolean;
  onToggle?: () => void;
  aside?: ReactNode;
  children: ReactNode;
}

function PaneGroup({ id, title, isOpen, onToggle, aside, children }: PaneGroupProps) {
  return (
    <section data-month={id} aria-label={title} className="scroll-mt-2 pt-2.5">
      <div className="flex min-h-11 items-center gap-2 pr-2 pl-3.5">
        <h2 className="min-w-0 flex-1 text-ui-sm font-medium text-muted-foreground">
          {onToggle === undefined ? (
            title
          ) : (
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={onToggle}
              className="-ml-2 flex min-h-11 items-center gap-1 rounded-full px-2 hover:text-foreground"
            >
              {title}
              <Chevron direction="down" className={cn("size-4.5", isOpen && "rotate-180")} />
            </button>
          )}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

interface HearInPaneProps {
  month: MonthOnPage;
}

function HearInPane({ month: { id, name } }: HearInPaneProps) {
  return (
    <Link
      {...useWayToHear(id)}
      resetScroll={false}
      className={cn(
        daysLinkClassName,
        "relative min-h-9 gap-1.5 rounded-full py-0.5 pr-3.5 pl-2.5 text-[0.875rem] after:absolute after:inset-x-0 after:-inset-y-1",
      )}
    >
      <PlayGlyph sounds={false} className="size-3.5" />
      {`Hear ${name}`}
    </Link>
  );
}

interface PaneRowProps {
  entry: DiaryEntry;
  entries: readonly DiaryEntry[];
  openId: string | undefined;
  /** The one day that Tab reaches. From there the arrows go on. */
  stopId: string | undefined;
}

function PaneRow({ entry, entries, openId, stopId }: PaneRowProps) {
  const isOpen = entry.id === openId;
  const { title, below } = paneWords(entry);
  const isPerson = entry.kind === "real";
  return (
    <li data-slot="diary-row" data-kind={entry.kind}>
      <Link
        {...wayToEntry(entries, entry)}
        state={fromDays}
        resetScroll={false}
        activeProps={{}}
        aria-current={isOpen ? "true" : undefined}
        aria-label={entryName(entry)}
        tabIndex={entry.id === stopId || entry.kind !== "day" ? 0 : -1}
        data-open={isOpen ? "" : undefined}
        data-stage-keys={isOpen ? "" : undefined}
        className={cn(
          listStageRowClassName,
          "min-h-14 gap-3 py-1.5 pl-2",
          isPerson && "pl-3.5",
          isOpen && "bg-tab-pill hover:bg-tab-pill dark:hover:bg-tab-pill",
        )}
      >
        {entry.kind !== "real" && (
          <DayPicture name={entry.picture} className="h-10.75 w-12 rounded-xl" />
        )}
        <span className="min-w-0 flex-1 wrap-anywhere">
          <span
            className={cn(
              "block",
              entry.kind === "talk" && "font-medium",
              isPerson && "text-ui-lead font-medium",
            )}
          >
            {title}
          </span>
          <span className="block text-ui-sm text-pretty text-muted-foreground">{below}</span>
        </span>
        <span className="text-ui-sm whitespace-nowrap text-muted-foreground">
          {shortDate(entry.day)}
        </span>
      </Link>
    </li>
  );
}

interface InAllRowsProps {
  rows: readonly InAll[];
}

function InAllRows({ rows }: InAllRowsProps) {
  const here = useHere(daysName);
  const note = useWhatCounts();
  const id = useId();
  if (rows.length === 0) return null;
  return (
    <PaneGroup title="In all">
      <ul>
        {rows.map(({ of, count, words }) => (
          <li key={of}>
            <Link
              {...wayBehind[of]}
              state={here}
              resetScroll={false}
              activeProps={{}}
              aria-labelledby={`${id}-${of}`}
              aria-describedby={of === "lines" ? `${id}-note` : undefined}
              className={cn(listStageRowClassName, "min-h-12")}
            >
              <span id={`${id}-${of}`} className="contents">
                <span className="min-w-[1.5em] font-medium tabular-nums">{count} </span>
                <span className="min-w-0 flex-1">{words}</span>
              </span>
              <Chevron direction="forward" className="size-4.5 text-muted-foreground" />
            </Link>
            {of === "lines" && (
              <p
                id={`${id}-note`}
                className="px-3.5 pb-1 text-ui-sm text-pretty text-muted-foreground"
              >
                {note}
              </p>
            )}
          </li>
        ))}
      </ul>
    </PaneGroup>
  );
}

const keepClassName =
  "inline-flex min-h-11 items-center text-ui-note font-medium underline decoration-input underline-offset-5";

const noRows: readonly RowOnPage[] = [];

interface PaneWords {
  readonly title: string;
  readonly below: string;
}

/** The date stands at the other end of the row, so the small words do without it. */
function paneWords(entry: DiaryEntry): PaneWords {
  switch (entry.kind) {
    case "day":
      return {
        title: entry.english,
        below: entry.more === undefined ? "" : `“${entry.more.english}”`,
      };
    case "real":
      return {
        title: `“${entry.caught === "word" ? `… ${entry.english} …` : entry.english}”`,
        below: `${entry.who}, for real`,
      };
    case "talk":
      return {
        title: entry.name,
        below: `A whole talk${entry.isFromMemory ? " without help" : ""}`,
      };
    default:
      return entry satisfies never;
  }
}

/** The day on the stage, or the first one in the list while that one is not in it. */
function stopOf(page: DiaryPage, openId: string | undefined): string | undefined {
  if (page.state === "first-day") return page.entry.id;
  if (page.state !== "days") return undefined;
  const inRows = page.rows
    .flatMap((row) => (row.kind === "year" ? row.months : row))
    .flatMap(({ entries }) => entries);
  const days = [...(page.top === undefined ? [] : [page.top.entry]), ...inRows].filter(isDay);
  return (days.find(({ id }) => id === openId) ?? days[0])?.id;
}

function isClosed(row: RowOnPage): boolean {
  return row.kind === "month" ? row.stands === "closed" : row.months.length === 0;
}

function partOf(list: HTMLElement | null, id: string): Element | null | undefined {
  return list?.querySelector(`[data-month="${id}"]`);
}

/** The last month that has reached the upper third of the list. */
function monthInSight(list: HTMLElement): string | undefined {
  const { top, height } = list.getBoundingClientRect();
  const parts = [...list.querySelectorAll<HTMLElement>("[data-month]")];
  const reached = parts.filter((part) => part.getBoundingClientRect().top <= top + height / 3);
  return (reached.at(-1) ?? parts[0])?.dataset["month"];
}
