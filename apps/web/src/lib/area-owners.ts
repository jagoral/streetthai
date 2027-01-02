import type { LearnerSession, SessionStore } from "../billing/session-store.ts";
import { parseStoredSession, sessionKey } from "../billing/session-store.ts";
import { politeWordKey, startedKey } from "../db/learner-voice-store.ts";
import { firstVisitKey } from "../features/first-visit/first-visit-key.ts";
import { foodMemoryKey } from "../features/food/food-text.ts";
import {
  areaKey,
  beginStorage,
  guestsFirstKey,
  isLeftHere,
  isOfFirstArea,
  isVouched,
  keysOf,
  nameIn,
  ofOwner,
  offeredToKey,
  ownerKey,
  removedKey,
  storageBehind,
  toPartKey,
  vouch,
  type Area,
  type AreaStorage,
} from "./area.ts";
import { forgetEnd } from "./ended-area.ts";
import type { InTurn } from "./in-turn.ts";
import { isPaying, PaymentOpenError } from "./payment-hold.ts";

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
   * Sends once more what the account does not have, before a sign-out, and answers whether the account holds everything
   * now. It never rejects, and takes a few seconds at most. Without it a sign-out empties nothing, because this device may hold the only copy.
   */
  readonly sendLast?: (() => Promise<boolean>) | undefined;
  /**
   * Ends the session with this token after the server has said that it does not know it. Without it the progress of its
   * owner stays in sight.
   */
  readonly endSession?: ((token: string) => Promise<void>) | undefined;
}

/**
 * Keeps the session of somebody whose code was right, in the area that is theirs. The area of this tab becomes theirs
 * when it has no owner and they have none here. What was learned in it before is asked about before anything is sent:
 * `OwnProgress`. Answers whether the tab must load anew, as always when the storage was lost under it. The steps are
 * `ChooseArea` and `FinishSignIn` of `specs/tla/AccountAreas.tla`.
 */
export async function enterArea(
  { area, openAll, inTurn, newName }: SharedBrowser,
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
    if (isLost && nameIn(all) === null) beginStorage(all, newName);
    const current = all.getItem(areaKey) ?? "";
    const owner = all.getItem(current + ownerKey);
    const own = areasOf(all, learnerId);
    const stays = owner === learnerId || (owner === null && own.length === 0);
    const found = stays ? current : own[0];
    const target = found ?? `area-${newName()}:`;
    if (target !== current) await refuseWhilePaying();
    const isAllKnown = isKnown(all, current);
    if (target !== current && owner !== null)
      all.setItem(current + toPartKey, isAllKnown ? ofOwner : "1");
    const isStillTheirs =
      target === current
        ? isAllKnown && owner === learnerId
        : all.getItem(target + toPartKey) === ofOwner;
    if (target === current && owner === null) all.setItem(target + guestsFirstKey, "1");
    all.setItem(target + ownerKey, learnerId);
    all.removeItem(target + toPartKey);
    forgetEnd(all, target);
    if (found === undefined || isStillTheirs) vouch(storageBehind(all, target), verified.token);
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
 * leave the session of somebody else there. When a no in another tab has just moved this session to a new area, it leaves
 * that one. When the session ended on the server meanwhile, nobody is asked whose it was. It rejects with a `PaymentOpenError`, and changes nothing, while a payment is
 * open in any tab. The step is `SignOut` of the model.
 */
export function leaveArea(
  { area, openAll, inTurn, newName }: SharedBrowser,
  { learnerId, token }: Pick<LearnerSession, "learnerId" | "token">,
  isPayingNow: () => Promise<boolean> = isPaying,
): Promise<void> {
  return inTurn(async () => {
    await refuseWhilePaying(isPayingNow);
    if (area.isLost()) return;
    const all = openAll();
    const current = all.getItem(areaKey) ?? "";
    const isMoved = current !== area.prefix() && tokenIn(all, current) === token;
    const prefix = isMoved ? current : area.prefix();
    if (current === prefix && all.getItem(prefix + ownerKey) === null)
      all.setItem(prefix + ownerKey, learnerId);
    if (all.getItem(prefix + ownerKey) !== null && !isVouched(storageBehind(all, prefix), token))
      all.setItem(prefix + toPartKey, "1");
    forgetEnd(all, prefix);
    if (isMoved) all.removeItem(prefix + sessionKey);
    if (current === prefix) all.setItem(areaKey, `area-${newName()}:`);
  });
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
    await refuseWhilePaying();
    browser.openAll().setItem(browser.area.prefix() + toPartKey, "1");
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
    await refuseWhilePaying();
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

/**
 * Another area loads all other tabs anew. A tab with an open payment could then not show whether it went through. Where
 * the browser cannot tell, nobody is held up.
 */
async function refuseWhilePaying(isPayingNow: () => Promise<boolean> = isPaying): Promise<void> {
  if (await isPayingNow().catch(() => false)) throw new PaymentOpenError();
}

/** The areas of an account in this browser, without one that its owner removed. */
function areasOf(all: AreaStorage, learnerId: string): readonly string[] {
  return keysOf(all)
    .filter((key) => key.endsWith(ownerKey) && all.getItem(key) === learnerId)
    .map((key) => key.slice(0, -ownerKey.length))
    .filter((prefix) => all.getItem(prefix + removedKey) === null);
}

/**
 * What goes along into the new area of somebody who says that the progress here is not theirs: that Start was pressed,
 * and the polite word, which they can change. Nothing else is copied there, or they would stand in what somebody else did.
 */
export const goesAlong: ReadonlySet<string> = new Set([startedKey, politeWordKey]);

/**
 * What somebody has before they learn anything. Nobody is asked about it, and it stays in the area that it is in. A soup
 * of the first visit is part of it, because what its lines leave behind is kept elsewhere.
 */
export const beforeLearning: ReadonlySet<string> = new Set([...goesAlong, firstVisitKey]);

/**
 * Whether an area holds more than that. Then the app looks into it for something to ask about. What Food keeps is never
 * asked about alone.
 */
export function isLearnedIn(all: AreaStorage, prefix: string): boolean {
  return keysIn(all, prefix).some((key) => {
    const name = key.slice(prefix.length);
    return !beforeLearning.has(name) && name !== offeredToKey && name !== foodMemoryKey;
  });
}

/** The keys of the area with this prefix, without those of the device. */
export function keysIn(all: AreaStorage, prefix: string): readonly string[] {
  return keysOf(all).filter((key) => (prefix === "" ? isOfFirstArea(key) : key.startsWith(prefix)));
}

/** Whether somebody is signed in there, and everything in it is known to be theirs. */
function isKnown(all: AreaStorage, prefix: string): boolean {
  const token = tokenIn(all, prefix);
  return token !== undefined && isVouched(storageBehind(all, prefix), token);
}

function tokenIn(all: AreaStorage, prefix: string): string | undefined {
  return parseStoredSession(all.getItem(prefix + sessionKey))?.token;
}

function open(openAll: () => AreaStorage): AreaStorage | undefined {
  try {
    return openAll();
  } catch {
    return undefined;
  }
}
