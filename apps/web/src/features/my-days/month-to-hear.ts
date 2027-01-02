import type { TalkLine } from "@streetthai/content";
import { useMemo } from "react";
import { monthName, monthOf } from "../days/day-words.ts";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { daysToHear } from "../days/diary-page.ts";
import { useDiary } from "./my-days.ts";
import { useDayLines } from "./use-day-lines.ts";

/** What "Hear December" plays, from the first day to the last. */
export interface MonthToHear {
  /** `2026-12` */
  readonly id: string;
  readonly name: string;
  readonly days: readonly HeardDay[];
}

export interface HeardDay {
  readonly day: DiaryDay;
  readonly line: TalkLine;
}

/** The days of a month that have a recording, or `undefined` while their lines load. */
export function useMonthToHear(id: string): MonthToHear | undefined {
  const entries = useDiary()?.entries;
  const inMonth = useMemo(
    () => entries?.filter((entry) => monthOf(entry.day) === id) ?? none,
    [entries, id],
  );
  const { isWaiting, lineOf } = useDayLines(
    inMonth.flatMap((entry) => (entry.kind === "day" ? (entry.line ?? []) : [])),
  );
  const hasDiary = entries !== undefined;
  return useMemo(() => {
    if (!hasDiary || isWaiting) return undefined;
    const days = daysToHear(inMonth, id, (line) => lineOf(line)?.spoken.clip !== undefined);
    return {
      id,
      name: id === "" ? "" : monthName(id),
      days: days.flatMap((day) => {
        const line = lineOf(day.line);
        return line === undefined ? [] : { day, line };
      }),
    };
  }, [hasDiary, id, inMonth, isWaiting, lineOf]);
}

const none: readonly DiaryEntry[] = [];
