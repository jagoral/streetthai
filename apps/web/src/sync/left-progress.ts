import { isConfirmed } from "@streetthai/progress";
import { placesKey } from "../features/topics/places.ts";
import type { ProgressHere } from "../features/settings/left-progress.ts";
import type { SessionStore } from "../billing/session-store.ts";
import {
  areaKey,
  endedKey,
  isVouched,
  keysOf,
  ownerKey,
  removedKey,
  type AreaStorage,
} from "../lib/area.ts";
import { leaveEndedArea, removeLeftProgress, type SharedBrowser } from "../lib/area-owners.ts";
import { endedAreas } from "../lib/ended-area.ts";
import type { AreaRecord, LookedAt } from "./area-record.ts";
import { phrasesOfNobody } from "./unclaimed.ts";

/** What Settings can do with the progress of an ended session: in the area of this tab, or in a hidden one. */
export interface LeftAreas {
  /** Whether the account holds all of what the area with this prefix holds. */
  isAllSent(prefix: string): Promise<boolean>;
  /** Removes the progress in this area and in no other one, and loads the app anew. */
  remove(prefix: string): Promise<void>;
  leave(): Promise<void>;
  look(): Promise<ProgressHere>;
}

export function createLeftProgress(
  browser: SharedBrowser,
  session: Pick<SessionStore, "read">,
  record: Pick<AreaRecord, "look">,
  lookInto: (prefix: string) => Promise<LookedAt>,
): LeftAreas {
  const { area, openAll, inTurn, loadAnew } = browser;
  return {
    async look() {
      const all = openAll();
      const signedIn = session.read();
      const known = signedIn === null ? endedAreas(all) : [];
      return {
        isAllSent:
          signedIn === null
            ? undefined
            : !isVouched(area.openStorage(), signedIn.token)
              ? "asked"
              : await record.look().then(
                  ({ now }) => isConfirmed(now),
                  () => undefined,
                ),
        others: areasOfOthers(all, signedIn?.learnerId)
          .filter((prefix) => !known.includes(prefix))
          .map((id) => ({ id, hint: all.getItem(id + endedKey) ?? undefined })),
        ofNobody: signedIn === null ? phrasesOfNobody(all) : 0,
      };
    },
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

/** The areas of accounts in which a phrase was opened and that nobody sees now, without that of the person who is signed in. */
function areasOfOthers(all: AreaStorage, learnerId: string | undefined): readonly string[] {
  return keysOf(all)
    .filter((key) => key.endsWith(ownerKey))
    .map((key) => key.slice(0, -ownerKey.length))
    .filter((prefix) => (all.getItem(areaKey) ?? "") !== prefix)
    .filter((prefix) => all.getItem(prefix + ownerKey) !== learnerId)
    .filter((prefix) => all.getItem(prefix + removedKey) === null)
    .filter((prefix) => all.getItem(prefix + placesKey) !== null);
}
