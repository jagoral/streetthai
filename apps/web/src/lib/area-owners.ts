import type { LearnerSession, SessionStore } from "../billing/session-store.ts";
import { parseStoredSession, sessionKey } from "../billing/session-store.ts";
import { politeWordKey, startedKey } from "../db/learner-voice-store.ts";
import {
  areaKey,
  beginStorage,
  isLeftHere,
  isOfFirstArea,
  isLeftOwned,
  keysOf,
  nameIn,
  leftFound,
  offeredToKey,
  ownerKey,
  removedKey,
  storageBehind,
  unsureKey,
  vouch,
  type Area,
  type AreaStorage,
} from "./area.ts";
import type { InTurn } from "./in-turn.ts";

/** A browser in which each owner has an area. */
export interface SharedBrowser {
  readonly area: Area;
  readonly openAll: () => AreaStorage;
  /** One sign-in or sign-out at a time, in all tabs. */
  readonly inTurn: InTurn;
  /** A name that no area ever had. */
  readonly newName: () => string;
  /** Loads the app anew, so that the tab opens the current area: at `address`, or where it is. */
  readonly loadAnew: (address?: string) => void;
  /**
   * Sends once more what the account does not have, before a sign-out. It never rejects, and takes a few seconds at
   * most. Without it a sign-out empties nothing, because this device may hold the only copy.
   */
  readonly sendLast?: (() => Promise<void>) | undefined;
  /**
   * Waits for the look for phrases from before a loss, after which `unsureKey` is right. It never rejects, and gives up
   * after some seconds. The person then stays in the area, from which nothing is sent before that look. Without it
   * nobody is asked about them yet, so a sign-in does not part from them.
   */
  readonly lookForLeft?: (() => Promise<void>) | undefined;
}

/**
 * Keeps the session of somebody whose code was right, in the area that is theirs. The area of this tab becomes
 * theirs only when nobody has signed out there or learned after it. Otherwise it stays as it is, unseen. What a guest
 * learned in it is asked about before anything is sent: `OwnProgress`. Answers whether the
 * tab must load anew, as always when the storage was lost under it. The steps are `ChooseArea` and `FinishSignIn` of `specs/tla/AccountAreas.tla`.
 */
export async function enterArea(
  { area, openAll, inTurn, newName, lookForLeft }: SharedBrowser,
  session: Pick<SessionStore, "write">,
  verified: LearnerSession,
): Promise<boolean> {
  let mustLoad = false;
  await inTurn(async () => {
    const all = open(openAll);
    if (all === undefined) {
      session.write(verified);
      return;
    }
    const { learnerId } = verified;
    const isLost = area.isLost();
    if (isLost && nameIn(all) === null) beginStorage(all, leftFound, newName);
    const current = all.getItem(areaKey) ?? "";
    const owner = all.getItem(current + ownerKey);
    const mayBeUnsure = current === "" && owner === null && lookForLeft !== undefined;
    if (mayBeUnsure && all.getItem(unsureKey) !== null) await lookForLeft();
    const isUnsure = mayBeUnsure && all.getItem(unsureKey) === leftFound;
    const own = areasOf(all, learnerId);
    const isFree = owner === null && (current === "" ? !isUnsure : !isLearnedIn(all, current));
    const stays = owner === learnerId || (isFree && own.length === 0);
    const target = stays ? current : (own[0] ?? `area-${newName()}:`);

    const wasTheirs = all.getItem(target + ownerKey) === learnerId;
    all.setItem(target + ownerKey, learnerId);
    if (!wasTheirs && !isLearnedIn(all, target)) vouch(storageBehind(all, target), verified.token);
    mustLoad = isLost || target !== area.prefix();
    if (!mustLoad) {
      session.write(verified);
    } else {
      all.setItem(target + sessionKey, JSON.stringify(verified));
      if (target !== current) all.removeItem(current + sessionKey);
    }
    all.setItem(areaKey, target);
  });
  return mustLoad;
}

/**
 * Makes a new, empty area the current one. What the owner of this one learned stays in theirs, and they find it
 * after the next sign-in. When the storage was lost, this tab no longer knows whose area it is in, and changes nothing:
 * the session is gone with the storage. An owner stays the owner, whoever signs out: a tab from before the areas can
 * leave the session of somebody else there. The step is `SignOut` of the model.
 */
export function leaveArea(
  { area, openAll, inTurn, newName }: SharedBrowser,
  { learnerId }: Pick<LearnerSession, "learnerId">,
): Promise<void> {
  return inTurn(async () => {
    if (area.isLost()) return;
    const all = openAll();
    const prefix = area.prefix();
    if (all.getItem(prefix + ownerKey) === null) all.setItem(prefix + ownerKey, learnerId);
    if ((all.getItem(areaKey) ?? "") === prefix) all.setItem(areaKey, `area-${newName()}:`);
  });
}

/**
 * Takes the owner from the first area when it holds phrases from before a loss. That person signed in while a release
 * without the exchange could not ask yet, and the phrases may be of somebody else. The area belongs to nobody then, and
 * the app asks about it. When they are signed in there now, they get an area of their own. When the browser refuses to
 * keep one, they are signed out, because removing needs no room. Answers whether the tab must load anew. Stopped at any
 * step, it begins again at the next start.
 */
export async function partFromUnsure({
  openAll,
  inTurn,
  newName,
}: Pick<SharedBrowser, "openAll" | "inTurn" | "newName">): Promise<boolean> {
  let mustLoad = false;
  await inTurn(async () => {
    const all = openAll();
    const learnerId = all.getItem(ownerKey);
    if (learnerId === null || !isLeftOwned(all)) return;
    const kept = all.getItem(sessionKey);
    mustLoad = kept !== null && (all.getItem(areaKey) ?? "") === "";
    if (mustLoad && kept !== null) {
      const other = areasOf(all, learnerId).find((prefix) => prefix !== "");
      const target = other ?? `area-${newName()}:`;
      try {
        all.setItem(target + ownerKey, learnerId);
        const token = parseStoredSession(kept)?.token;
        if (other === undefined && token !== undefined) vouch(storageBehind(all, target), token);
        all.setItem(target + sessionKey, kept);
        all.removeItem(ownerKey);
        all.setItem(areaKey, target);
      } catch {
        if (other === undefined) all.removeItem(target + ownerKey);
        all.removeItem(target + sessionKey);
      }
    }
    all.removeItem(ownerKey);
    all.removeItem(sessionKey);
  });
  return mustLoad;
}

/**
 * Whether this tab shows the progress of an account although nobody is signed in, as after a session has ended. In the
 * moment between a sign-out and the load after it, another area is the current one already.
 */
export function showsLeftProgress(
  { area, openAll }: Pick<SharedBrowser, "area" | "openAll">,
  session: Pick<SessionStore, "read">,
): boolean {
  if (session.read() !== null || !isLeftHere(area)) return false;
  return (openAll().getItem(areaKey) ?? "") === area.prefix();
}

/**
 * Makes a new, empty area the current one, when somebody says that the progress of an ended session is not theirs. It
 * stays for its owner, as after a sign-out. Answers whether it was done: not when somebody has signed in meanwhile.
 * The step is `SignOut` of the model.
 */
export async function leaveEndedArea(
  browser: SharedBrowser,
  session: Pick<SessionStore, "read">,
): Promise<boolean> {
  let isLeft = false;
  await browser.inTurn(async () => {
    if (!showsLeftProgress(browser, session)) return;
    browser.openAll().setItem(areaKey, `area-${browser.newName()}:`);
    isLeft = true;
  });
  return isLeft;
}

/**
 * Removes the progress of an account from this device, after somebody has confirmed it. A new, empty area becomes the
 * current one at once. The old one is deleted at a start of the app, also when not all of it was sent. Answers whether
 * it was done: not when somebody has signed in meanwhile, and never in an area of nobody. When the browser refuses to
 * write, it rejects, and everything is as before. The step is `Remove` of the
 * model.
 */
export async function removeLeftProgress(
  browser: SharedBrowser,
  session: Pick<SessionStore, "read">,
): Promise<boolean> {
  const { area, openAll, inTurn, newName } = browser;
  let isRemoved = false;
  await inTurn(async () => {
    const all = openAll();
    const prefix = area.prefix();
    const before = all.getItem(areaKey);
    if (!showsLeftProgress(browser, session)) return;
    all.setItem(areaKey, `area-${newName()}:`);
    try {
      all.setItem(prefix + removedKey, "1");
    } catch (error) {
      if (before === null) all.removeItem(areaKey);
      else all.setItem(areaKey, before);
      throw error;
    }
    isRemoved = true;
  });
  return isRemoved;
}

/** The areas of an account in this browser, without one that its owner removed. */
function areasOf(all: AreaStorage, learnerId: string): readonly string[] {
  return keysOf(all)
    .filter((key) => key.endsWith(ownerKey) && all.getItem(key) === learnerId)
    .map((key) => key.slice(0, -ownerKey.length))
    .filter((prefix) => all.getItem(prefix + removedKey) === null);
}

/** What somebody has before they learn anything. It may go to whoever signs in. */
export const beforeLearning: ReadonlySet<string> = new Set([startedKey, politeWordKey]);

/**
 * Whether an area holds more than that. Then a sign-in leaves it alone, and the app looks into it for something to ask
 * about. Both must ask here: what only one of them saw could never be reached again.
 */
export function isLearnedIn(all: AreaStorage, prefix: string): boolean {
  return keysIn(all, prefix).some((key) => {
    const name = key.slice(prefix.length);
    return !beforeLearning.has(name) && name !== offeredToKey;
  });
}

/** The keys of the area with this prefix, without those of the device. */
export function keysIn(all: AreaStorage, prefix: string): readonly string[] {
  return keysOf(all).filter((key) => (prefix === "" ? isOfFirstArea(key) : key.startsWith(prefix)));
}

function open(openAll: () => AreaStorage): AreaStorage | undefined {
  try {
    return openAll();
  } catch {
    return undefined;
  }
}
