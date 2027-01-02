import type { LocalDay } from "../old-lines/met-days.ts";

/** `2026-12` of `2026-12-28`. */
export function monthOf(day: LocalDay): string {
  return day.slice(0, 7);
}

/** "28 Dec" */
export function shortDate(day: LocalDay): string {
  return `${dateOf(day)} ${monthName(day).slice(0, 3)}`;
}

/** "Saturday 28 November" */
export function longDate(day: LocalDay): string {
  return `${weekdays[new Date(`${day}T00:00Z`).getUTCDay()] ?? ""} ${dateAndMonth(day)}`;
}

/** "28 November" */
export function dateAndMonth(day: LocalDay): string {
  return `${dateOf(day)} ${monthName(day)}`;
}

/** "November", also of `2026-11`. */
export function monthName(day: LocalDay): string {
  return months[Number(day.slice(5, 7)) - 1] ?? "";
}

/** "November 2026", also of `2026-11`. */
export function monthAndYear(day: LocalDay): string {
  return `${monthName(day)} ${day.slice(0, 4)}`;
}

export function daysEarlier(day: LocalDay, count: number): LocalDay {
  return new Date(Date.parse(`${day}T00:00Z`) - count * dayLength).toISOString().slice(0, 10);
}

/** The same date so many months before, or `undefined` when that month has no such date. */
export function monthsEarlier(day: LocalDay, count: number): LocalDay | undefined {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  const earlier = new Date(Date.UTC(year, month - 1 - count, date));
  return earlier.getUTCDate() === date ? earlier.toISOString().slice(0, 10) : undefined;
}

function dateOf(day: LocalDay): number {
  return Number(day.slice(8));
}

const dayLength = 86_400_000;
const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
