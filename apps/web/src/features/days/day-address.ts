import type { DiaryDay, DiaryEntry } from "./diary-entry.ts";
import { isDay } from "./diary-entry.ts";

/** A Big Talk in the diary. */
export type DiaryTalk = Extract<DiaryEntry, { kind: "talk" }>;

/**
 * What stands behind the `#` in the address of a day: `2026-11-28`, and `2026-11-28.2` for the second thing that was
 * told on that date. A browser never sends that part to a server, and it does not say what somebody did.
 */
export function addressOfDay(entries: readonly DiaryEntry[], day: DiaryDay): string {
  const place = toldOn(entries, day.day).findIndex(({ id }) => id === day.id);
  return place < 1 ? day.day : `${day.day}.${place + 1}`;
}

/** The day at an address, or `undefined` when it is not there any more. */
export function dayAt(entries: readonly DiaryEntry[], address: string): DiaryDay | undefined {
  const [date = "", place = "1"] = address.split(".");
  return toldOn(entries, date)[Number(place) - 1];
}

/** The same for a whole talk: `2026-11-11.lunch-with-ploy`. */
export function addressOfTalk({ day, talk }: Pick<DiaryTalk, "day" | "talk">): string {
  return `${day}.${talk}`;
}

/** The talk at an address, and the newest one without an address. */
export function talkAt(entries: readonly DiaryEntry[], address: string): DiaryTalk | undefined {
  return talksIn(entries).find((talk) => address === "" || addressOfTalk(talk) === address);
}

/** The whole talks of a diary, the newest first. */
export function talksIn(entries: readonly DiaryEntry[]): readonly DiaryTalk[] {
  return entries.flatMap((entry) => (entry.kind === "talk" ? entry : []));
}

function toldOn(entries: readonly DiaryEntry[], date: string): readonly DiaryDay[] {
  return entries
    .filter(isDay)
    .filter(({ day }) => day === date)
    .toReversed();
}
