import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import type { Clock } from "../../billing/clock.ts";
import { parseMetDays } from "./met-days.parse.ts";

/** A day of the Learner by the clock and the time zone of the device, such as `2026-12-26`. */
export type LocalDay = string;

/** On how many different days the Learner has met a line, and the last of them. */
export interface MetDays {
  readonly days: number;
  readonly last: LocalDay;
}

/** What the device keeps. */
export interface MetRecord {
  /** The last day on which the Learner met any line. */
  readonly last: LocalDay;
  /** The last such day before `last`. */
  readonly before?: LocalDay | undefined;
  /** The lines by their ids: phrases, and the words that the Learner says in the first conversation. */
  readonly lines: ReadonlyMap<string, MetDays>;
  readonly offer?: Offer | undefined;
  /** The old lines that the Learner did not remember when they last came back. */
  readonly missed?: readonly string[] | undefined;
}

/** The old lines that Home brought back on one day. */
export interface Offer {
  readonly day: LocalDay;
  readonly lines: readonly string[];
  /** Those that the Learner has left behind today, heard or not. It only grows, and may hold others than `lines`. */
  readonly passed: readonly string[];
  /** The last new phrase of the Scene that the day ends with. Once it is met, the second part comes. */
  readonly until?: string | undefined;
  /** How often `until` has moved today. Of two devices, the one that has moved it more often is right. */
  readonly moved?: number | undefined;
}

/**
 * What ends the day after the last phrase of its Scene. Home hands it on from phrase to phrase in the history,
 * so that the page of a phrase does not choose old phrases itself.
 */
export interface DayEnd {
  /** The last new phrase of the Scene that the day ends with. */
  readonly until: string;
  /** How many old phrases come after it. Where none does, the day ends right there. */
  readonly left: number;
}

/**
 * Keeps on this device on how many days the Learner has met each line, so that old ones can come back. What of it goes
 * to the account of a Learner is decided in `sync/area-stores.ts`. `oldLines` reads it. Injected from the composition root (`router.tsx`) through the router
 * context key `metDays`.
 */
export interface MetDaysStore {
  /** Every line that was met since the device keeps days. */
  read(): ReadonlyMap<string, MetDays>;
  today(): LocalDay;
  /**
   * Whether a day is today, or tomorrow for a Learner who has flown west. A day after that comes from a clock
   * that was wrong, and does not count.
   */
  isToday(day: LocalDay): boolean;
  yesterday(): LocalDay;
  /** How many days ago the Learner last met a line on another day than today, or `undefined` when they never did. */
  daysAway(): number | undefined;
  /** Counts today for a line, once. `wasMet` says that it was met before, maybe on a day that nobody kept. */
  meet(id: string, wasMet?: boolean): void;
  /** Counts today for an old line that was heard where it came back. The Learner's place in the Topics stays. */
  repeat(id: string): void;
  /** The old lines that the Learner did not remember. One that is heard again leaves them. */
  missed(): ReadonlySet<string>;
  /** Notes whether the Learner did not remember an old line. */
  miss(id: string, isMissed: boolean): void;
  /** The lines that came back last. */
  offer(): Offer | undefined;
  /** Moves the end of today to another phrase. */
  moveEnd(until: string): void;
  /** Keeps what today brings. Once there are lines and an end for today they stay, and only `passed` grows. */
  keepOffer(offer: Offer): void;
}

export const metDaysKey = "streetthai.met-days.v1";

/** When the browser blocks the storage, the days last until the app reloads. */
export function createMetDaysStore(
  openStorage: () => SettingStorage,
  clock: Pick<Clock, "now">,
): MetDaysStore {
  let known: MetRecord | undefined;
  let text: string | null | undefined;
  let isFull = false;

  /** What the storage holds now, because another tab may have written there. It is read again only when it changed. */
  function record(): MetRecord | undefined {
    if (isFull) return known;
    try {
      const now = openStorage().getItem(metDaysKey);
      if (now === text) return known;
      text = now;
      known = parseMetDays(now) ?? known;
    } catch {
      return known;
    }
    return known;
  }

  const today = () => dayFrom(clock.now(), 0);

  function isNow(day: LocalDay): boolean {
    return day === today() || day === dayFrom(clock.now(), 1);
  }

  function meet(id: string, wasMet = false): void {
    const kept = record();
    const before = kept?.lines.get(id);
    if (before !== undefined && isNow(before.last)) return;
    const now = today();
    const days = (before?.days ?? (wasMet ? 1 : 0)) + 1;
    keep({
      ...daysOnce(kept, now),
      lines: new Map([...(kept?.lines ?? []), [id, { days, last: now }]]),
      offer: kept?.offer,
      missed: kept?.missed,
    });
  }

  function miss(id: string, isMissed: boolean): void {
    const kept = record();
    const others = kept?.missed?.filter((one) => one !== id) ?? [];
    if (kept === undefined || (!isMissed && others.length === (kept.missed?.length ?? 0))) return;
    keep({ ...kept, missed: isMissed ? [...others, id] : others });
  }

  function keep(next: MetRecord): void {
    known = next;
    try {
      openStorage().setItem(metDaysKey, JSON.stringify({ ...next, lines: [...next.lines] }));
    } catch {
      isFull = true;
    }
  }

  /** The last two days on which the Learner was here, once they are here on the day `now`. */
  function daysOnce(
    kept: MetRecord | undefined,
    now: LocalDay,
  ): Pick<MetRecord, "last" | "before"> {
    if (kept === undefined) return { last: now };
    if (isNow(kept.last)) return { last: kept.last, before: kept.before };
    return { last: now, before: kept.last < now ? kept.last : kept.before };
  }

  return {
    read: () => record()?.lines ?? new Map<string, MetDays>(),
    today,
    isToday: isNow,
    yesterday: () => dayFrom(clock.now(), -1),
    daysAway() {
      const kept = record();
      const now = today();
      const day = [kept?.last, kept?.before].find((one) => one !== undefined && one < now);
      return day === undefined ? undefined : (Date.parse(now) - Date.parse(day)) / dayLength;
    },
    meet,
    repeat(id) {
      meet(id, true);
      miss(id, false);
    },
    missed: () => new Set(record()?.missed),
    miss,
    offer: () => record()?.offer,
    moveEnd(until) {
      const kept = record();
      if (kept?.offer !== undefined && isNow(kept.offer.day))
        keep({ ...kept, offer: { ...kept.offer, until } });
    },
    keepOffer(offer) {
      const kept = record();
      const made = kept?.offer !== undefined && isNow(kept.offer.day) ? kept.offer : offer;
      const lines = made.lines.length > 0 ? made.lines : offer.lines;
      const passed = [...new Set([...made.passed, ...offer.passed])];
      const until = made.until ?? offer.until;
      const next = { day: made.day, lines, passed, ...(until !== undefined && { until }) };
      keep({ ...(kept ?? { last: today(), lines: new Map() }), offer: next });
    },
  };
}

const dayLength = 86_400_000;

function dayFrom(now: Date, days: number): LocalDay {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const [month, day] = [date.getMonth() + 1, date.getDate()].map((part) =>
    String(part).padStart(2, "0"),
  );
  return `${date.getFullYear()}-${month}-${day}`;
}
