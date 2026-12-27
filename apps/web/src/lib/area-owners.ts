import type { LearnerSession, SessionStore } from "../billing/session-store.ts";
import { sessionKey } from "../billing/session-store.ts";
import { politeWordKey, startedKey } from "../db/learner-voice-store.ts";
import {
  areaKey,
  ownerKey,
  removedKey,
  sinceKey,
  unsureKey,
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
  /** Whether the database of this tab may hold something from before `since`. It never rejects. */
  readonly holdsOlder?: ((since: string) => Promise<boolean>) | undefined;
}

/**
 * Keeps the session of somebody whose code was right, in the area that is theirs. The area of this tab becomes
 * theirs only when nobody else can have learned there. Otherwise it stays as it is, unseen. Answers whether the
 * tab must load anew. The steps are `ChooseArea` and `FinishSignIn` of `specs/tla/AccountAreas.tla`.
 */
export async function enterArea(
  { area, openAll, inTurn, newName, holdsOlder }: SharedBrowser,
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
    const current = all.getItem(areaKey) ?? "";
    const owner = all.getItem(current + ownerKey);
    const since = current === "" && owner === null ? all.getItem(sinceKey) : null;
    const isUnsure = since !== null && (await holdsOlder?.(since)) === true;
    const own = keysOf(all)
      .filter((key) => key.endsWith(ownerKey) && all.getItem(key) === learnerId)
      .map((key) => key.slice(0, -ownerKey.length))
      .filter((prefix) => all.getItem(prefix + removedKey) === null);
    const isFree = owner === null && (current === "" ? !isUnsure : !holdsProgress(all, current));
    const stays = owner === learnerId || (isFree && own.length === 0);
    const target = stays ? current : (own[0] ?? `area-${newName()}:`);

    if (isUnsure) all.setItem(unsureKey, "1");
    all.setItem(target + ownerKey, learnerId);
    mustLoad = target !== area.prefix();
    if (!mustLoad) {
      session.write(verified);
    } else {
      all.setItem(target + sessionKey, JSON.stringify(verified));
      all.removeItem(current + sessionKey);
    }
    all.setItem(areaKey, target);
  });
  return mustLoad;
}

/**
 * Makes a new, empty area the current one. What the owner of this one learned stays in theirs, and they find it
 * after the next sign-in. The step is `SignOut` of the model.
 */
export function leaveArea(
  { area, openAll, inTurn, newName }: SharedBrowser,
  { learnerId }: Pick<LearnerSession, "learnerId">,
): Promise<void> {
  return inTurn(async () => {
    const all = openAll();
    const prefix = area.prefix();
    all.setItem(prefix + ownerKey, learnerId);
    if ((all.getItem(areaKey) ?? "") === prefix) all.setItem(areaKey, `area-${newName()}:`);
  });
}

/** Whether this tab shows the progress of an account although nobody is signed in, as after a session has ended. */
export function showsLeftProgress(area: Area, session: Pick<SessionStore, "read">): boolean {
  try {
    return session.read() === null && area.openStorage().getItem(ownerKey) !== null;
  } catch {
    return false;
  }
}

/**
 * Removes the progress of an account from this device, after somebody has confirmed it. A new, empty area becomes the
 * current one at once. The old one is deleted at a start of the app, also when not all of it was sent. Answers whether
 * it was done: not when somebody has signed in meanwhile, and never in an area of nobody. When the browser refuses to
 * write, it rejects, and everything is as before. The step is `Remove` of the
 * model.
 */
export async function removeLeftProgress(
  { area, openAll, inTurn, newName }: SharedBrowser,
  session: Pick<SessionStore, "read">,
): Promise<boolean> {
  let isRemoved = false;
  await inTurn(async () => {
    const all = openAll();
    const prefix = area.prefix();
    const before = all.getItem(areaKey);
    if ((before ?? "") !== prefix || !showsLeftProgress(area, session)) return;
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

/** What somebody has before they learn anything. It may go to whoever signs in. */
const beforeLearning: ReadonlySet<string> = new Set([startedKey, politeWordKey]);

function holdsProgress(all: AreaStorage, prefix: string): boolean {
  return keysOf(all).some(
    (key) => key.startsWith(prefix) && !beforeLearning.has(key.slice(prefix.length)),
  );
}

function keysOf(all: AreaStorage): readonly string[] {
  return Array.from({ length: all.length }, (_, index) => all.key(index) ?? "");
}

function open(openAll: () => AreaStorage): AreaStorage | undefined {
  try {
    return openAll();
  } catch {
    return undefined;
  }
}
