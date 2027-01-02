import type { SettingStorage } from "../../lib/device-switch.ts";
import type { LocalDay } from "../old-lines/met-days.ts";
import { daysEarlier } from "./day-words.ts";
import { openedDaysKey } from "./diary-keys.ts";
import { parseOpenedDays, type OpenedDays } from "./diary.parse.ts";

/** Knows whether somebody still has to read what comes after the tap on “I said it aloud”. */
export interface OpenedDaysStore {
  /**
   * Call it once when a day opens. It answers whether the page says what comes after the tap: on the first three days that
   * are opened, and on the first one after a week.
   */
  open(today: LocalDay): boolean;
}

export function createOpenedDays(openStorage: () => SettingStorage): OpenedDaysStore {
  let known: OpenedDays | undefined;

  function read(): OpenedDays | undefined {
    try {
      known = parseOpenedDays(openStorage().getItem(openedDaysKey)) ?? known;
    } catch {
      return known;
    }
    return known;
  }

  return {
    open(today) {
      const { times, last } = read() ?? { times: 0, last: today };
      known = { times: Math.min(times + 1, timesToRead), last: today };
      try {
        openStorage().setItem(openedDaysKey, JSON.stringify(known));
      } catch {
        return times < timesToRead;
      }
      return times < timesToRead || last <= daysEarlier(today, 7);
    },
  };
}

const timesToRead = 3;
