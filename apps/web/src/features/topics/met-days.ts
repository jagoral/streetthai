import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import type { Clock } from "../../billing/clock.ts";
import { parseMetDays } from "./met-days.parse.ts";

/** On how many different days the Learner has met a phrase, and the last of them as `2026-12-26`. */
export interface MetDays {
  readonly days: number;
  readonly last: string;
}

export type MetDaysById = ReadonlyMap<string, MetDays>;

/**
 * Keeps on this device on how many days the Learner has met each phrase, so that Home can bring old ones back.
 * Nothing of it is synced. Injected from the composition root (`router.tsx`) through the router context key
 * `metDays`.
 */
export interface MetDaysStore {
  /** The phrases by their ids. One that was met before the device kept days is missing. */
  read(): MetDaysById;
  /** The day of the Learner, by the clock of the device. */
  today(): string;
  yesterday(): string;
  /** Counts today for a phrase, once. `wasMet` says that it was met before, maybe on a day that nobody kept. */
  note(id: string, wasMet: boolean): void;
}

export const metDaysKey = "streetthai.met-days.v1";

/** When the browser blocks the storage, the days last until the app reloads. */
export function createMetDaysStore(
  openStorage: () => SettingStorage,
  clock: Pick<Clock, "now">,
): MetDaysStore {
  let known: MetDaysById | undefined;
  let isFull = false;

  function readKept(): MetDaysById | undefined {
    try {
      return parseMetDays(openStorage().getItem(metDaysKey));
    } catch {
      return undefined;
    }
  }

  const read = () => (known ??= readKept() ?? new Map());
  const today = () => dayOf(clock.now());

  return {
    read,
    today,
    yesterday() {
      const now = clock.now();
      return dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    },
    note(id, wasMet) {
      const kept = (isFull ? undefined : readKept()) ?? read();
      const last = today();
      const before = kept.get(id);
      if (before?.last === last) {
        known = kept;
        return;
      }
      const days = (before?.days ?? (wasMet ? 1 : 0)) + 1;
      known = new Map([...kept, [id, { days, last }]]);
      try {
        openStorage().setItem(metDaysKey, JSON.stringify([...known]));
      } catch {
        isFull = true;
      }
    },
  };
}

function dayOf(date: Date): string {
  const [month, day] = [date.getMonth() + 1, date.getDate()].map((part) =>
    String(part).padStart(2, "0"),
  );
  return `${date.getFullYear()}-${month}-${day}`;
}
