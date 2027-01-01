import { dayKeyPrefix, lastCopyKey, notNowKey } from "../features/days/diary-keys.ts";
import { parseEntryText } from "../features/days/diary.parse.ts";
import { keysOf, type AreaStorage } from "../lib/area.ts";

/**
 * Says up to which one of the days in an area the app knew whose they are, because it noted everything else there in the
 * record at the same moment. A day that was told later may be of somebody else. No record holds the days themselves.
 */
export const daysNotedKey = "streetthai.days-noted.v1";

/** Call it where the record is written. */
export function noteDays(storage: AreaStorage): void {
  const told = daysIn(storage, "").map(({ toldAt }) => toldAt);
  if (told.length > 0) storage.setItem(daysNotedKey, String(Math.max(...told)));
}

/** The moment of the last day that is noted in an area, before any day when none is. */
export function notedUntil(storage: Pick<AreaStorage, "getItem">, prefix = ""): number {
  const noted = storage.getItem(prefix + daysNotedKey);
  return noted === null ? beforeAllDays : Number(noted);
}

/** Whether somebody told a day there, or with `notIn` one that this other area does not have. */
export function hasDaysIn(all: AreaStorage, prefix: string, notIn?: string): boolean {
  return daysIn(all, prefix).some(
    ({ name }) => notIn === undefined || all.getItem(notIn + name) === null,
  );
}

/** Whether somebody told a day there after the app knew last whose the days are. */
export function hasNewDaysIn(all: AreaStorage, prefix: string): boolean {
  const until = notedUntil(all, prefix);
  return daysIn(all, prefix).some(({ toldAt }) => toldAt > until);
}

/** Adds the days of one area to another one, where they stay what they are. */
export function copyDays(
  all: AreaStorage,
  from: string,
  to: string,
  which: "all" | "noted" | "new" = "all",
): void {
  const until = notedUntil(all, from);
  for (const { name, text, toldAt } of daysIn(all, from)) {
    const isWanted = which === "all" || toldAt <= until === (which === "noted");
    if (isWanted && all.getItem(to + name) === null) all.setItem(to + name, text);
  }
  if (which !== "noted") return;
  for (const name of [lastCopyKey, notNowKey]) {
    const value = all.getItem(from + name);
    if (value !== null) all.setItem(to + name, value);
  }
}

const beforeAllDays = -1;

interface DayInArea {
  readonly name: string;
  readonly text: string;
  readonly toldAt: number;
}

function daysIn(all: AreaStorage, prefix: string): readonly DayInArea[] {
  return keysOf(all).flatMap((key) => {
    if (!key.startsWith(prefix + dayKeyPrefix)) return [];
    const text = all.getItem(key) ?? "";
    return [
      {
        name: key.slice(prefix.length),
        text,
        toldAt: parseEntryText(text)?.toldAt ?? beforeAllDays,
      },
    ];
  });
}
