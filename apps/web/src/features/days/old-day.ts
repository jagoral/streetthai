import type { LocalDay } from "../old-lines/met-days.ts";
import { daysEarlier, monthsEarlier } from "./day-words.ts";
import { isDay, type DiaryDay } from "./diary-entry.ts";
import type { DiaryNow } from "./diary.ts";

/** The old day on top of *My Days*. */
export interface OldDay {
  readonly entry: DiaryDay;
  /** "Five weeks ago you told Ploy:" */
  readonly words: string;
}

/**
 * The day that was told exactly a year ago, or else six months ago, and so on down to a week, or else the very first one.
 * It is another one than on the last day on which the page was open, when there is another one.
 */
export function oldDayOnTop(
  { entries, lastTop }: Pick<DiaryNow, "entries" | "lastTop">,
  today: LocalDay,
): OldDay | undefined {
  const sayable = entries.filter(isDay).filter(({ line }) => line !== undefined);
  const first = sayable.at(-1)?.day;
  const found = [...timesAgo(today), { day: first, words: "On your first day" }].flatMap(
    ({ day, words }): readonly OldDay[] => {
      const entry = sayable.find((one) => one.day === day);
      return entry === undefined ? [] : [{ entry, words: `${words} you told ${entry.to}:` }];
    },
  );
  const wasLast = ({ entry }: OldDay) => entry.day === lastTop?.day;
  const isStillToday = lastTop?.on === today;
  return (isStillToday ? found.find(wasLast) : found.find((old) => !wasLast(old))) ?? found[0];
}

interface TimeAgo {
  readonly day: LocalDay | undefined;
  readonly words: string;
}

function timesAgo(today: LocalDay): readonly TimeAgo[] {
  return [
    { day: monthsEarlier(today, 12), words: "A year ago" },
    { day: monthsEarlier(today, 6), words: "Six months ago" },
    { day: monthsEarlier(today, 3), words: "Three months ago" },
    { day: monthsEarlier(today, 2), words: "Two months ago" },
    { day: monthsEarlier(today, 1), words: "A month ago" },
    { day: daysEarlier(today, 35), words: "Five weeks ago" },
    { day: daysEarlier(today, 28), words: "Four weeks ago" },
    { day: daysEarlier(today, 21), words: "Three weeks ago" },
    { day: daysEarlier(today, 14), words: "Two weeks ago" },
    { day: daysEarlier(today, 7), words: "A week ago" },
  ];
}
