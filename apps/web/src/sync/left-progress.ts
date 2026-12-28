import { isConfirmed } from "@streetthai/progress";
import type { SessionStore } from "../billing/session-store.ts";
import type { LeftProgress } from "../features/settings/left-progress.ts";
import { removedKey } from "../lib/area.ts";
import {
  leaveEndedArea,
  removeLeftProgress,
  showsLeftProgress,
  type SharedBrowser,
} from "../lib/area-owners.ts";
import { endedAreas } from "../lib/ended-area.ts";
import type { AreaRecord, LookedAt } from "./area-record.ts";

/** What Settings can do with the progress of ended sessions: in the area of this tab, and in hidden ones. */
export function createLeftProgress(
  browser: SharedBrowser,
  session: Pick<SessionStore, "read">,
  record: Pick<AreaRecord, "look">,
  lookInto: (prefix: string) => Promise<LookedAt>,
): Pick<LeftProgress, "isAllSent" | "remove" | "leave"> {
  const { openAll, inTurn, loadAnew } = browser;
  return {
    async isAllSent() {
      if (showsLeftProgress(browser, session) && !isConfirmed((await record.look()).now))
        return false;
      for (const prefix of endedAreas(openAll()))
        if (!isConfirmed((await lookInto(prefix)).now)) return false;
      return true;
    },
    async remove() {
      let isRemoved = await removeLeftProgress(browser, session);
      await inTurn(async () => {
        if (session.read() !== null) return;
        for (const prefix of endedAreas(openAll())) {
          openAll().setItem(prefix + removedKey, "1");
          isRemoved = true;
        }
      });
      loadAnew(isRemoved ? "/" : undefined);
    },
    async leave() {
      const isLeft = await leaveEndedArea(browser, session);
      loadAnew(isLeft ? "/" : undefined);
    },
  };
}
