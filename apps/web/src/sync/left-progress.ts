import { isConfirmed, parseDeviceRecord } from "@streetthai/progress";
import type { SessionStore } from "../billing/session-store.ts";
import type { LeftProgress } from "../features/settings/left-progress.ts";
import { leaveEndedArea, removeLeftProgress, type SharedBrowser } from "../lib/area-owners.ts";
import { recordKey, type AreaRecord } from "./area-record.ts";

/** What Settings can do with the progress that a signed-out account left in the area of this tab. */
export function createLeftProgress(
  browser: SharedBrowser,
  session: Pick<SessionStore, "read">,
  record: Pick<AreaRecord, "note">,
): Pick<LeftProgress, "isAllSent" | "remove" | "leave"> {
  const { area, loadAnew } = browser;
  return {
    async isAllSent() {
      await record.note();
      const noted = parseDeviceRecord(area.openStorage().getItem(recordKey));
      return noted !== undefined && isConfirmed(noted);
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
