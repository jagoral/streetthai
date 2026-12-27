import { isConfirmed } from "@streetthai/progress";
import type { SessionStore } from "../billing/session-store.ts";
import type { LeftProgress } from "../features/settings/left-progress.ts";
import { leaveEndedArea, removeLeftProgress, type SharedBrowser } from "../lib/area-owners.ts";
import type { AreaRecord } from "./area-record.ts";

/** What Settings can do with the progress that a signed-out account left in the area of this tab. */
export function createLeftProgress(
  browser: SharedBrowser,
  session: Pick<SessionStore, "read">,
  record: Pick<AreaRecord, "look">,
): Pick<LeftProgress, "isAllSent" | "remove" | "leave"> {
  const { loadAnew } = browser;
  return {
    async isAllSent() {
      return isConfirmed((await record.look()).now);
    },
    async remove() {
      const isRemoved = await removeLeftProgress(browser, session);
      loadAnew(isRemoved ? "/" : undefined);
    },
    async leave() {
      const isLeft = await leaveEndedArea(browser, session);
      loadAnew(isLeft ? "/" : undefined);
    },
  };
}
