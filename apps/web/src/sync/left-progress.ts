import { isConfirmed } from "@streetthai/progress";
import type { SessionStore } from "../billing/session-store.ts";
import { removedKey } from "../lib/area.ts";
import { leaveEndedArea, removeLeftProgress, type SharedBrowser } from "../lib/area-owners.ts";
import { endedAreas } from "../lib/ended-area.ts";
import type { AreaRecord, LookedAt } from "./area-record.ts";

/** What Settings can do with the progress of an ended session: in the area of this tab, or in a hidden one. */
export interface LeftAreas {
  /** Whether the account holds all of what the area with this prefix holds. */
  isAllSent(prefix: string): Promise<boolean>;
  /** Removes the progress in this area and in no other one, and loads the app anew. */
  remove(prefix: string): Promise<void>;
  leave(): Promise<void>;
}

export function createLeftProgress(
  browser: SharedBrowser,
  session: Pick<SessionStore, "read">,
  record: Pick<AreaRecord, "look">,
  lookInto: (prefix: string) => Promise<LookedAt>,
): LeftAreas {
  const { area, openAll, inTurn, loadAnew } = browser;
  return {
    async isAllSent(prefix) {
      const { now } = await (prefix === area.prefix() ? record.look() : lookInto(prefix));
      return isConfirmed(now);
    },
    async remove(prefix) {
      let isRemoved = false;
      if (prefix === area.prefix()) isRemoved = await removeLeftProgress(browser, session);
      else
        await inTurn(async () => {
          if (session.read() !== null || !endedAreas(openAll()).includes(prefix)) return;
          openAll().setItem(prefix + removedKey, "1");
          isRemoved = true;
        });
      loadAnew(isRemoved ? "/" : undefined);
    },
    async leave() {
      const isLeft = await leaveEndedArea(browser, session);
      loadAnew(isLeft ? "/" : undefined);
    },
  };
}
