import type { LinkProps } from "@tanstack/react-router";
import { addressOfDay, addressOfTalk } from "../days/day-address.ts";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { where } from "../three-places/where.ts";

/** Where an entry opens. */
export function wayToEntry(entries: readonly DiaryEntry[], entry: DiaryEntry): WayIn {
  switch (entry.kind) {
    case "day":
      return wayToDay(entries, entry);
    case "real":
      return { to: where.people, hash: entry.day };
    case "talk":
      return { to: where.held, hash: addressOfTalk(entry), hashScrollIntoView: false };
    default:
      return entry satisfies never;
  }
}

export function wayToDay(entries: readonly DiaryEntry[], day: DiaryDay): WayIn {
  return { to: where.day, hash: addressOfDay(entries, day), hashScrollIntoView: false };
}

export function wayToMonth(month: string): WayIn {
  return { to: where.month, hash: month, hashScrollIntoView: false };
}

export type WayIn = Pick<LinkProps, "to" | "hash" | "hashScrollIntoView">;
