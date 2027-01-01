import { noteFacts, parseDeviceRecord, type DeviceRecord } from "@streetthai/progress";
import type { SessionStore } from "../billing/session-store.ts";
import { sessionKey } from "../billing/session-store.ts";
import { lastAccessKey } from "../billing/last-access.ts";
import {
  AnsweredElsewhereError,
  MoreLearnedError,
} from "../features/account/answered-elsewhere.ts";
import type { UnclaimedProgress } from "../features/account/claim-sheet.tsx";
import { missedKey } from "../features/answer-drill/missed-store.ts";
import { lastCopyKey, lastTopKey, notNowKey } from "../features/days/diary-keys.ts";
import { noteKeyPrefix } from "../features/saved/saved-notes.ts";
import { parsePlaces } from "../features/topics/places.parse.ts";
import { placesKey } from "../features/topics/places.ts";
import {
  areaKey,
  asksInKey,
  endedKey,
  guestsFirstKey,
  keysOf,
  offeredToKey,
  onlyOwnerKey,
  ownerKey,
  removedKey,
  toPartKey,
  vouchedKey,
  type Area,
  foundKey,
  isVouched,
  type AreaStorage,
} from "../lib/area.ts";
import { isLearnedIn, keysIn } from "../lib/area-owners.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { askedOwnerKey } from "./lazy-sync.ts";
import { recordKey, type AreaRecord, type AreaRecordOptions } from "./area-record.ts";
import { parseClaims, type Claims } from "./claims.parse.ts";
import { noteArea, type OldDatabase } from "./delete-old-areas.ts";
import { daysNotedKey, hasDaysIn } from "./days-of-areas.ts";
import { comesAlong, copyChecks, copyEntered, onlyAboutThem } from "./entered.ts";
import { isMoreThan, newSince } from "./new-since.ts";

export interface UnclaimedOptions extends Pick<AreaRecordOptions, "today" | "newId"> {
  readonly area: Area;
  readonly openAll: () => AreaStorage;
  readonly session: Pick<SessionStore, "read">;
  /** The record of the area of this tab. */
  readonly record: Pick<AreaRecord, "take">;
  /** The turns of signing in and signing out. It must reject where there are none. */
  readonly inAreaTurn: InTurn;
  /** The turns that taps on Save take too. It must reject where there are none. */
  readonly inSavedTurn: InTurn;
  readonly openDatabase: (name: string) => Promise<OldDatabase>;
  /** Opens the database of this tab, which can itself wait for the turn of signing in. So it comes before that turn. */
  readonly openOwn: () => Promise<unknown>;
}

/** "Are these phrases yours?" After each answer the app must load anew. */
export interface UnclaimedQuestion {
  readonly found: UnclaimedProgress;
  /** The email address of whoever is asked, and whose account gets it after a yes. */
  readonly account: string;
  /** Takes it into the account of whoever is signed in. */
  yes(): Promise<void>;
  /** It is not theirs. They are never asked about it again, unless more is there, but Settings still offers it. */
  no(): Promise<void>;
}

/**
 * Looks for progress of nobody to ask the person who is signed in about. `undefined` when there is none, or when they
 * have said no. The rules are in ADR-0008, "Each owner has an area in the browser". A yes is `Claim` of
 * `specs/tla/AccountAreas.tla`.
 */
export async function findUnclaimed(
  options: UnclaimedOptions,
): Promise<UnclaimedQuestion | undefined> {
  const { openAll, session } = options;
  const learnerId = session.read()?.learnerId;
  if (learnerId === undefined || !isTheirs(options)) return undefined;
  for (const prefix of areasToOffer(options)) {
    const { [learnerId]: refused } = parseClaims(openAll().getItem(prefix + claimsKey));
    if (refused === openedIn(openAll(), prefix)) continue;
    const question = await questionAbout(options, prefix, learnerId).catch(() => undefined);
    if (question !== undefined) return question;
  }
  return undefined;
}

/**
 * All progress of nobody that the person who is signed in may still claim, also after a no: the way back for Settings.
 * An area that cannot be read now is left out, and does not hide the others.
 */
export async function findAllUnclaimed(
  options: UnclaimedOptions,
): Promise<readonly UnclaimedQuestion[]> {
  const learnerId = options.session.read()?.learnerId;
  if (learnerId === undefined || !isTheirs(options)) return [];
  const questions: UnclaimedQuestion[] = [];
  for (const prefix of areasToOffer(options)) {
    const question = await questionAbout(options, prefix, learnerId).catch(() => undefined);
    if (question !== undefined) questions.push(question);
  }
  return questions;
}

async function questionAbout(
  options: UnclaimedOptions,
  prefix: string,
  learnerId: string,
): Promise<UnclaimedQuestion | undefined> {
  const { openAll, session } = options;
  let found: UnclaimedProgress | undefined;
  let isTheirOld = false;
  await options.inAreaTurn(async () => {
    if (!isOfNobody(openAll(), prefix)) return;
    const { entries } = await noteArea(options, prefix);
    isTheirOld = openAll().getItem(prefix + offeredToKey) !== null;
    found = foundIn(options, prefix, entries);
    if (isTheirOld && found === undefined) openAll().setItem(prefix + removedKey, "1");
  });
  const shown = found;
  return (
    shown && {
      found: shown,
      account: session.read()?.email ?? "",
      async yes() {
        await options.openOwn();
        await options.inAreaTurn(() => take(options, prefix, shown));
      },
      no: () =>
        options.inAreaTurn(async () => {
          const isAsked = isTheirs(options) && session.read()?.learnerId === learnerId;
          if (!isAsked) return;
          if (!isOfNobody(openAll(), prefix))
            throw new AnsweredElsewhereError("it is taken already");
          noteNo(openAll(), prefix, learnerId);
          if (!isTheirOld) openAll().removeItem(prefix + offeredToKey);
        }),
    }
  );
}

function foundIn(
  options: UnclaimedOptions,
  prefix: string,
  entries: DeviceRecord["entries"],
): UnclaimedProgress | undefined {
  const all = options.openAll();
  const isTheirOld = all.getItem(prefix + offeredToKey) !== null;
  const unknown = newSince(undefined, isTheirOld ? unknownHere(options, entries) : entries);
  if (unknown === undefined && hasDaysIn(all, prefix, options.area.prefix())) return onlyAboutThem;
  return (
    unknown && {
      ...unknown,
      ...(isTheirOld && { isAskedOfThemAlone: true }),
      ...(comesAlong(all, prefix, options.area.prefix()) && { hasNameToo: true }),
    }
  );
}

/** Holds the answers in the area that they are about, by account. So they last longer than the area of that person. */
export const claimsKey = "streetthai.claims.v1";

/** Notes that the progress in an area of nobody is not of this person. */
export function noteNo(all: AreaStorage, prefix: string, learnerId: string): void {
  const claims = parseClaims(all.getItem(prefix + claimsKey));
  const next: Claims = { ...claims, [learnerId]: openedIn(all, prefix) };
  all.setItem(prefix + claimsKey, JSON.stringify(next));
}

/**
 * Whether this tab is in the current area, that one belongs to whoever is signed in, and all in it is known to be
 * theirs. Before that `OwnProgress` asks, because a yes here also notes what is new in their own area.
 */
function isTheirs({ area, openAll, session }: UnclaimedOptions): boolean {
  const signedIn = session.read();
  return (
    signedIn !== null &&
    area.openStorage().getItem(ownerKey) === signedIn.learnerId &&
    isVouched(area.openStorage(), signedIn.token) &&
    (openAll().getItem(areaKey) ?? "") === area.prefix()
  );
}

/** How many phrases wait here for anybody who signs in. */
export function phrasesOfNobody(all: AreaStorage): number {
  return areasOfNobody(all)
    .filter((prefix) => all.getItem(prefix + offeredToKey) === null)
    .reduce((count, prefix) => count + openedIn(all, prefix), 0);
}

function areasOfNobody(all: AreaStorage): readonly string[] {
  const prefixes = new Set(keysOf(all).map((key) => /^area-[^:]+:/.exec(key)?.[0] ?? ""));
  return [...prefixes].filter((prefix) => isOfNobody(all, prefix));
}

function isOfNobody(all: AreaStorage, prefix: string): boolean {
  return (
    isLearnedIn(all, prefix) &&
    (all.getItem(areaKey) ?? "") !== prefix &&
    all.getItem(prefix + ownerKey) === null &&
    all.getItem(prefix + removedKey) === null
  );
}

/**
 * Without those that only somebody else is asked about, because they may hold their progress. The person who is asked
 * about such an area hears only of what they do not have yet.
 */
function areasToOffer({ openAll, session }: UnclaimedOptions): readonly string[] {
  const all = openAll();
  const learnerId = session.read()?.learnerId;
  return areasOfNobody(all).filter((prefix) => {
    const offeredTo = all.getItem(prefix + offeredToKey);
    return offeredTo === null || offeredTo === learnerId;
  });
}

/**
 * What the person who is asked does not have yet. Nothing is left of it after a yes whose deletion stopped half-way, and
 * the area can go then.
 */
function unknownHere({ area, openAll, today }: UnclaimedOptions, entries: DeviceRecord["entries"]) {
  const own = parseDeviceRecord(openAll().getItem(area.prefix() + recordKey));
  if (own === undefined) return entries;
  return new Map(
    [...entries].filter(
      ([, entry]) => entry.kind !== "choice" && noteFacts(own, [entry], today()) !== own,
    ),
  );
}

/** How many phrases were opened there. It is read without the database, which would otherwise open at each start. */
function openedIn(all: AreaStorage, prefix: string): number {
  return parsePlaces(all.getItem(prefix + placesKey))?.opened.length ?? 0;
}

/**
 * Copies first and marks the other area only then, so that a stop in between loses nothing: the question comes once
 * more, and what was copied is known by its ids. From the first copy on nobody else is asked about that area,
 * unless this person says no after all. What never travels is copied first, because no later question would name it.
 */
async function take(
  options: UnclaimedOptions,
  prefix: string,
  shown: UnclaimedProgress,
): Promise<void> {
  const { area, openAll, record } = options;
  const check = () => {
    if (!isTheirs(options)) throw new RangeError("somebody else is signed in now");
  };
  check();
  if (!areasToOffer(options).includes(prefix))
    throw new AnsweredElsewhereError("another tab has said yes");
  const { entries } = await noteArea(options, prefix);
  if (isMoreThan(shown, foundIn(options, prefix, entries)))
    throw new MoreLearnedError("more was learned there");
  await record.take({ entries: withoutRemovals(entries) }, () => {
    if (!isTheirs(options)) return false;
    openAll().setItem(prefix + offeredToKey, area.openStorage().getItem(ownerKey) ?? "");
    copyEntered(openAll(), prefix, area.prefix());
    copyChecks(openAll(), prefix, area.prefix());
    return true;
  });
  check();
  copyWhatIsMissing(openAll(), prefix, area.prefix());
  openAll().setItem(prefix + removedKey, "1");
}

/** The question names only what is added. A save that was removed there would leave the account without a word. */
function withoutRemovals(entries: DeviceRecord["entries"]): DeviceRecord["entries"] {
  return new Map([...entries].filter(([, entry]) => entry.kind !== "save" || !entry.isRemoved));
}

/** What never travels, such as the name, comes along where this person has none here. */
function copyWhatIsMissing(all: AreaStorage, from: string, to: string): void {
  for (const key of keysIn(all, from)) {
    const name = key.slice(from.length);
    const value = all.getItem(key);
    const isOfTheArea = ofOneArea.has(name) || name.startsWith(noteKeyPrefix);
    if (isOfTheArea || value === null || all.getItem(to + name) !== null) continue;
    all.setItem(to + name, value);
  }
}

/**
 * What says something about an area or an account and nothing about what somebody learned. The missed answers come
 * through the record, which knows those that this person has understood since.
 */
const ofOneArea: ReadonlySet<string> = new Set([
  missedKey,
  sessionKey,
  ownerKey,
  offeredToKey,
  vouchedKey,
  removedKey,
  toPartKey,
  guestsFirstKey,
  onlyOwnerKey,
  endedKey,
  asksInKey,
  foundKey,
  recordKey,
  claimsKey,
  askedOwnerKey,
  lastAccessKey,
  daysNotedKey,
  lastCopyKey,
  lastTopKey,
  notNowKey,
]);
