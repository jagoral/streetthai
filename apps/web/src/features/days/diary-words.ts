import type { LocalDay } from "../old-lines/met-days.ts";
import { dateAndMonth, monthsEarlier, shortDate } from "./day-words.ts";
import type { Told } from "./diary-entry.ts";
import type { DiaryNow } from "./diary.ts";

export interface RowWords {
  readonly title: string;
  readonly below: string;
}

/** The words of an entry in a list, on *My Days* and in its copy. */
export function rowWords(entry: Told): RowWords {
  const date = shortDate(entry.day);
  switch (entry.kind) {
    case "day":
      return {
        title: entry.english,
        below: entry.more === undefined ? date : `${date}, “${entry.more.english}”`,
      };
    case "real":
      return entry.caught === "word"
        ? {
            title: `“… ${entry.english} …”`,
            below: `${entry.who}, for real, one word you caught, ${date}`,
          }
        : { title: `“${entry.english}”`, below: `${entry.who}, for real, ${date}` };
    case "talk":
      return {
        title: entry.name,
        below: `A whole talk${entry.isFromMemory ? " without help" : ""}, ${date}`,
      };
    default:
      return entry satisfies never;
  }
}

export interface PageSight {
  readonly today: LocalDay;
  /** A browser there loses its data more easily than an app on a phone. */
  readonly isOnLaptop: boolean;
}

/** What stands beside "Keep a copy". The date of a copy never goes away. */
export function copyWords(
  { entries, lastCopy }: DiaryNow,
  { today, isOnLaptop }: PageSight,
): string {
  if (lastCopy === undefined)
    return isOnLaptop ? "No copy yet." : "No copy yet. A lost phone takes them along.";
  const { day, at } = lastCopy;
  const isOld = day <= (monthsEarlier(today, 12) ?? "");
  const year = isOld ? ` ${day.slice(0, 4)}` : "";
  const isBehind = entries.some(({ toldAt }) => toldAt > at);
  return `Last copy: ${dateAndMonth(day)}${year}.${isBehind ? " Newer days are not in it." : ""}`;
}

/** Whether the page asks near its top to keep a copy, and then not again at its end. */
export function asksToKeepCopy(
  { entries, lastCopy, isNotNow }: DiaryNow,
  { isOnLaptop }: Pick<PageSight, "isOnLaptop">,
): boolean {
  const days = new Set(entries.map(({ day }) => day)).size;
  return lastCopy === undefined && days >= 7 && (isOnLaptop || !isNotNow);
}
