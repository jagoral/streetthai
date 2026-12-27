import type { SettingStorage } from "../../lib/device-switch.ts";
import { parseLastVisit } from "./stall-visits.parse.ts";

/** The last talk at the drinks stall that the Learner finished. */
export interface LastVisit {
  /** How many talks they finished. */
  readonly visits: number;
  /** With its article, such as "an iced tea". */
  readonly drink: string;
  readonly baht: number;
  /** The ids of the lines that they have said at the stall so far, so that the next talk asks for them from memory. */
  readonly said: readonly string[];
}

/**
 * Keeps the last talk at the drinks stall on this device, so that the next one differs from it. Injected from
 * the composition root (`router.tsx`) through the router context key `stallVisits`.
 */
export interface StallVisits {
  /** `undefined` before the first talk was finished. */
  last(): LastVisit | undefined;
  finished(visit: LastVisit): void;
}

export const stallVisitKey = "streetthai.stall-visit.v1";

/** When the browser blocks the storage, the last talk counts until the app reloads. */
export function createStallVisits(openStorage: () => SettingStorage): StallVisits {
  let latest: LastVisit | undefined;
  return {
    last() {
      try {
        return parseLastVisit(openStorage().getItem(stallVisitKey)) ?? latest;
      } catch {
        return latest;
      }
    },
    finished({ visits, drink, baht, said }) {
      latest = { visits, drink, baht, said };
      try {
        openStorage().setItem(stallVisitKey, JSON.stringify(latest));
      } catch {
        return;
      }
    },
  };
}
