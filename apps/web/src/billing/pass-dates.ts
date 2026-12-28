import { MS_PER_DAY } from "@streetthai/entitlements/client";

export function daysAfter(from: Date, days: number): Date {
  return new Date(from.getTime() + days * MS_PER_DAY);
}

/** The same day of the next month, or the last day of a shorter one, as Paddle counts it. */
export function monthAfter(from: Date): Date {
  const next = new Date(from);
  next.setUTCMonth(next.getUTCMonth() + 1);
  if (next.getUTCDate() !== from.getUTCDate()) next.setUTCDate(0);
  return next;
}

/**
 * The last day on which Paddle tries a refused payment again: 30 days after it, or the day before the next payment
 * if that is sooner. So two payments never meet.
 */
export function lastTryDay(refusedAt: Date): Date {
  const lastOf30 = daysAfter(refusedAt, 30);
  const beforeNext = daysAfter(monthAfter(refusedAt), -1);
  return lastOf30 < beforeNext ? lastOf30 : beforeNext;
}

/** When we remind a Learner of the first payment. */
export function reminderDay(paysAt: Date): Date {
  return daysAfter(paysAt, -2);
}

/** For example "Sunday 3 January", by the clock of this device. */
export function localDay(date: Date): string {
  return dayFormat.format(date).replace(",", "");
}

/** For example "3 January", by the clock of this device. */
export function localDate(date: Date): string {
  return dateFormat.format(date);
}

/** For example "18:45", by the clock of this device. */
export function localHour(date: Date): string {
  return hourFormat.format(date);
}

export function localTimeZone(): string {
  return hourFormat.resolvedOptions().timeZone;
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });
const hourFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
