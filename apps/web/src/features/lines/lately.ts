import type { LocalDay } from "../old-lines/met-days.ts";
import type { SettingStorage } from "../../lib/device-switch.ts";
import { parseLately, type UsedLine } from "./lately.parse.ts";

/** Which lines the Learner played or showed on this device, the last one first, each with its last day. */
export interface Lately {
  read(): readonly UsedLine[];
  note(id: string): void;
}

/** It stays on the device. Nothing of it goes to an account. */
export const latelyKey = "streetthai.lately.v1";

/** When the browser refuses to write, a note is lost, and the line plays and shows all the same. */
export function createLately(openStorage: () => SettingStorage, today: () => LocalDay): Lately {
  function read(): readonly UsedLine[] {
    try {
      return parseLately(openStorage().getItem(latelyKey));
    } catch {
      return [];
    }
  }

  return {
    read,
    note(id) {
      const others = read().filter(([kept]) => kept !== id);
      const next: readonly UsedLine[] = [[id, today()], ...others];
      try {
        openStorage().setItem(latelyKey, JSON.stringify(next.slice(0, mostKept)));
      } catch {
        return;
      }
    },
  };
}

const mostKept = 50;
