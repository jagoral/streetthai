import {
  endSession,
  type LearnerSession,
  type NoteLast,
  type SessionStore,
} from "../billing/session-store.ts";
import {
  areaKey,
  asksInKey,
  endedKey,
  keysOf,
  ownerKey,
  removedKey,
  toPartKey,
  type AreaStorage,
} from "./area.ts";
import type { SharedBrowser } from "./area-owners.ts";
import { isPaying } from "./payment-hold.ts";

type EndedBrowser = Pick<SharedBrowser, "area" | "openAll" | "inTurn" | "newName" | "loadAnew">;

/**
 * Ends a session after the server has said that it does not know it any more, and hides what its owner has learned until
 * they sign in again. Nothing else may call it: a phone without a signal, or a date, says nothing about a session. The step
 * is `SessionEnds` of `specs/tla/AccountAreas.tla`.
 */
export async function endAndHide(
  browser: EndedBrowser,
  session: Pick<SessionStore, "read" | "write">,
  token: string,
  noteLast?: NoteLast,
): Promise<void> {
  await endSession(session, token, noteLast, (ended) => markEnded(browser, ended));
  await followEnd(browser, session);
}

/** The mark says that the area waits for its owner. It is written before the session goes, so a full storage keeps both. */
function markEnded({ area }: EndedBrowser, { email }: LearnerSession): void {
  const storage = area.openStorage();
  storage.setItem(endedKey, hintOf(email));
  storage.setItem(toPartKey, "1");
}

/**
 * Makes a new, empty area the current one when the session of this one has ended. While a payment is open it waits, because
 * all tabs load anew. Then the next look or start does it, and so it does after a stop. When somebody has signed in here
 * since, also in a tab with an older version, the mark goes.
 */
export async function followEnd(
  browser: EndedBrowser,
  session: Pick<SessionStore, "read">,
  isPayingNow: () => Promise<boolean> = isPaying,
): Promise<void> {
  const { area, openAll, inTurn, newName, loadAnew } = browser;
  const isMarked = () =>
    !area.isLost() &&
    (openAll().getItem(areaKey) ?? "") === area.prefix() &&
    openAll().getItem(area.prefix() + endedKey) !== null;
  if (!isMarked()) return;
  let isHidden = false;
  await inTurn(async () => {
    const paying = await isPayingNow().catch(() => false);
    if (!isMarked()) return;
    if (session.read() !== null) {
      forgetEnd(openAll(), area.prefix());
      return;
    }
    if (paying) return;
    const next = `area-${newName()}:`;
    openAll().setItem(area.prefix() + asksInKey, next);
    openAll().setItem(areaKey, next);
    isHidden = true;
  });
  if (isHidden) loadAnew("/");
}

/** Its owner is back. */
export function forgetEnd(all: AreaStorage, prefix: string): void {
  for (const key of [endedKey, asksInKey]) all.removeItem(prefix + key);
}

/** The hidden areas of ended sessions, without those that somebody removed. */
export function endedAreas(all: AreaStorage): readonly string[] {
  return keysOf(all)
    .filter((key) => key.endsWith(endedKey))
    .map((key) => key.slice(0, -endedKey.length))
    .filter((prefix) => (all.getItem(areaKey) ?? "") !== prefix)
    .filter((prefix) => all.getItem(prefix + ownerKey) !== null)
    .filter((prefix) => all.getItem(prefix + removedKey) === null);
}

/**
 * The hint of the account whose phrases were hidden when this area began, for the question whose it is. `undefined` after
 * an answer, and after somebody has signed in here.
 */
export function hiddenAccount(
  { area, openAll }: Pick<SharedBrowser, "area" | "openAll">,
  session: Pick<SessionStore, "read">,
): string | undefined {
  const all = openAll();
  if (session.read() !== null || all.getItem(area.prefix() + ownerKey) !== null) return undefined;
  const hidden = endedAreas(all).find(
    (prefix) => all.getItem(prefix + asksInKey) === area.prefix(),
  );
  return hidden === undefined ? undefined : (all.getItem(hidden + endedKey) ?? undefined);
}

/** Somebody said that it is not theirs. It stays for its owner. */
export function startEmpty(all: AreaStorage): void {
  for (const prefix of endedAreas(all)) all.removeItem(prefix + asksInKey);
}

/**
 * `to…n@gmail.com`, or `to…n@e….com` where the address is not from a service that everybody uses: a domain can be the name of
 * its owner. Enough for them to tell two of their addresses apart, and too little for anybody else. Of a short name it is only
 * the first letter.
 */
function hintOf(email: string): string {
  const [name = "", domain = ""] = email.toLowerCase().split("@");
  const ending = domain.lastIndexOf(".");
  const shown =
    sharedDomains.has(domain) || ending < 1
      ? domain
      : `${domain.slice(0, 1)}…${domain.slice(ending)}`;
  const known = name.length < 6 ? `${name.slice(0, 1)}…` : `${name.slice(0, 2)}…${name.slice(-1)}`;
  return `${known}@${shown}`;
}

const sharedDomains: ReadonlySet<string> = new Set([
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "icloud.com",
  "live.com",
  "me.com",
  "outlook.com",
  "proton.me",
  "yahoo.com",
]);
