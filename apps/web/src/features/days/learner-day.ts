import type { LocalDay } from "../old-lines/met-days.ts";

/**
 * The day of the Learner for the Daily Talk, *Today* and *My Days*. It begins at 4 in the morning by the clock of the
 * phone, so a talk after midnight still belongs to the evening.
 */
export function learnerDay(now: Date): LocalDay {
  const isNight = now.getHours() < firstHour;
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - (isNight ? 1 : 0));
  return new Date(day).toISOString().slice(0, 10);
}

const firstHour = 4;
