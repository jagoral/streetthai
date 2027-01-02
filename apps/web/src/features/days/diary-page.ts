import type { LocalDay } from "../old-lines/met-days.ts";
import { monthAndYear, monthName, monthOf, monthsEarlier } from "./day-words.ts";
import { isDay, type DiaryDay, type DiaryEntry } from "./diary-entry.ts";
import type { DiaryNow } from "./diary.ts";
import { picturesFor } from "./month-pictures.ts";
import { oldDayOnTop, type OldDay } from "./old-day.ts";

export interface PageQuestion {
  readonly today: LocalDay;
  /** How many lines the Learner has learned. The same number stands in *Phrases*. */
  readonly linesLearned: number;
  /** The ids of the Big Talks that were held on any phone: what `talksHeld` gives. */
  readonly talksHeld: ReadonlySet<string>;
  /** The ids of the months and years that somebody has opened with a tap. */
  readonly opened: ReadonlySet<string>;
}

/** What stands on *My Days*. */
export type DiaryPage = EmptyPage | CameAlongPage | FirstDayPage | WholePage;

/** Before the first talk. */
export interface EmptyPage {
  readonly state: "empty";
}

/** Nothing was told on this phone yet, but something was learned before. */
export interface CameAlongPage {
  readonly state: "came-along";
  readonly inAll: readonly InAll[];
}

export interface FirstDayPage {
  readonly state: "first-day";
  readonly entry: DiaryDay;
}

export interface WholePage {
  readonly state: "days";
  /** Missing when no day has a line to say. */
  readonly top?: OldDay;
  /** The newest first. What stands on top is never in an open month. */
  readonly rows: readonly RowOnPage[];
  readonly inAll: readonly InAll[];
  /** The Big Talks without a date here, for "Before this phone". */
  readonly talksBeforeThisPhone: readonly string[];
}

export type RowOnPage = MonthOnPage | YearOnPage;

interface ClosableRow {
  /** `2026-12` or `2026`, for `opened`. */
  readonly id: string;
  /** "December", or "December 2026" where the diary has two. */
  readonly name: string;
  /** How many entries a tap on "All of December", or on the name of a closed row, would still show. */
  readonly hidden: number;
  /** For a closed row: up to four of the days in it. */
  readonly pictures: readonly DiaryDay[];
}

export interface MonthOnPage extends ClosableRow {
  readonly kind: "month";
  readonly stands: "whole" | "newest" | "closed";
  /** What stands under the name. */
  readonly entries: readonly DiaryEntry[];
  /** Whether "Hear December" stands here. */
  readonly canBeHeard: boolean;
}

export interface YearOnPage extends ClosableRow {
  readonly kind: "year";
  /** Empty while the year is closed. */
  readonly months: readonly MonthOnPage[];
}

/** One row of "In all". One that would be 0 is missing. */
export interface InAll {
  readonly of: "talks" | "people" | "lines";
  readonly count: number;
  /** What stands behind the number: "whole talks from memory". */
  readonly words: string;
}

export function diaryPage(now: DiaryNow, question: PageQuestion): DiaryPage {
  const { entries } = now;
  const { today } = question;
  const inAll = numbersOf(entries, question);
  const [only, ...others] = entries;
  if (only === undefined)
    return inAll.length === 0 ? { state: "empty" } : { state: "came-along", inAll };
  if (others.length === 0 && isDay(only)) return { state: "first-day", entry: only };
  const top = oldDayOnTop(now, today);
  const held = new Set(talksIn(entries));
  return {
    state: "days",
    ...(top !== undefined && { top }),
    rows: rowsOf(entries, top?.entry, question),
    inAll,
    talksBeforeThisPhone: [...question.talksHeld].filter((talk) => !held.has(talk)),
  };
}

/** The days beside one in the diary, for the two arrows. The first and the last day have only one. */
export function daysNextTo(entries: readonly DiaryEntry[], id: string): DaysNextTo {
  const days = entries.filter(isDay);
  const place = days.findIndex((day) => day.id === id);
  const earlier = place === -1 ? undefined : days[place + 1];
  const later = days[place - 1];
  return { ...(earlier !== undefined && { earlier }), ...(later !== undefined && { later }) };
}

export interface DaysNextTo {
  readonly earlier?: DiaryDay;
  readonly later?: DiaryDay;
}

/** What "Hear December" plays: the days of `2026-12` as they were lived, with a line whose sound can play now. */
export function daysToHear(
  entries: readonly DiaryEntry[],
  month: string,
  canPlay: (line: string) => boolean,
): readonly DiaryDay[] {
  return daysWithLine(entries.filter(({ day }) => monthOf(day) === month))
    .filter(({ line }) => line !== undefined && canPlay(line))
    .toReversed();
}

function daysWithLine(entries: readonly DiaryEntry[]): readonly DiaryDay[] {
  return entries.filter(isDay).filter(({ line }) => line !== undefined);
}

function rowsOf(
  all: readonly DiaryEntry[],
  top: DiaryDay | undefined,
  { today, opened }: PageQuestion,
): readonly RowOnPage[] {
  const months = Map.groupBy(all, ({ day }) => monthOf(day));
  const ids = [...months.keys()];
  const current = monthOf(today);
  const before = monthOf(monthsEarlier(`${current}-01`, 1) ?? current);
  const isRecent = (id: string) => id >= before;
  const shortened = ids.some(isRecent) ? before : ids[0];
  const isTwice = (id: string) => ids.filter((one) => one.slice(5) === id.slice(5)).length > 1;

  function monthRow(id: string): MonthOnPage {
    const inMonth = months.get(id) ?? [];
    const below = inMonth.filter((entry) => entry !== top);
    const stands =
      id >= current || opened.has(id) ? "whole" : id === shortened ? "newest" : "closed";
    const entries =
      stands === "whole" ? below : stands === "newest" ? below.slice(0, newestOfMonth) : [];
    const hidden = below.length - entries.length;
    return {
      kind: "month",
      id,
      name: isTwice(id) ? monthAndYear(id) : monthName(id),
      stands: stands === "newest" && hidden === 0 ? "whole" : stands,
      entries,
      hidden,
      pictures: stands === "closed" ? picturesFor(inMonth, all) : [],
      canBeHeard: daysWithLine(inMonth).length >= leastToHear,
    };
  }

  function yearRow(year: string, inYear: readonly string[]): YearOnPage {
    const isOpen = opened.has(year);
    const entries = inYear.flatMap((id) => months.get(id) ?? []);
    return {
      kind: "year",
      id: year,
      name: year,
      hidden: isOpen ? 0 : entries.filter((entry) => entry !== top).length,
      pictures: isOpen ? [] : picturesFor(entries, all),
      months: isOpen ? inYear.map(monthRow).filter(hasSomething) : [],
    };
  }

  const lastWholeYear = Number(current.slice(0, 4)) - 2;
  const isInYearRow = (id: string) => Number(id.slice(0, 4)) <= lastWholeYear;
  const old = ids.filter((id) => isInYearRow(id) && id !== shortened);
  return [
    ...ids
      .filter((id) => !old.includes(id))
      .map(monthRow)
      .filter(hasSomething),
    ...[...Map.groupBy(old, (id) => id.slice(0, 4))].map(([year, inYear]) => yearRow(year, inYear)),
  ];
}

/** A month whose only day stands on top has no heading of its own when it is open. */
function hasSomething({ stands, entries }: MonthOnPage): boolean {
  return stands === "closed" || entries.length > 0;
}

function numbersOf(
  entries: readonly DiaryEntry[],
  { talksHeld, linesLearned }: PageQuestion,
): readonly InAll[] {
  const talks = new Set([...talksHeld, ...talksIn(entries)]).size;
  const people = entries.filter(({ kind }) => kind === "real").length;
  const numbers: readonly InAll[] = [
    { of: "talks", count: talks, words: `whole talk${talks === 1 ? "" : "s"} from memory` },
    { of: "people", count: people, words: `real ${people === 1 ? "person" : "people"} you heard` },
    { of: "lines", count: linesLearned, words: `line${linesLearned === 1 ? "" : "s"} learned` },
  ];
  return numbers.filter(({ count }) => count > 0);
}

function talksIn(entries: readonly DiaryEntry[]): readonly string[] {
  return entries.flatMap((entry) => (entry.kind === "talk" ? entry.talk : []));
}

const newestOfMonth = 7;

const leastToHear = 5;
