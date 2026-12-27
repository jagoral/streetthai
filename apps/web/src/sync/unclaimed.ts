import { currentPhraseId } from "@streetthai/content";
import { noteFacts, parseDeviceRecord, type DeviceRecord } from "@streetthai/progress";
import type { SessionStore } from "../billing/session-store.ts";
import { sessionKey } from "../billing/session-store.ts";
import { lastAccessKey } from "../billing/last-access.ts";
import type { UnclaimedProgress } from "../features/account/claim-sheet.tsx";
import { missedKey } from "../features/answer-drill/missed-store.ts";
import { noteKeyPrefix } from "../features/saved/saved-notes.ts";
import { parsePlaces } from "../features/topics/places.parse.ts";
import { placesKey } from "../features/topics/places.ts";
import {
  areaKey,
  keysOf,
  offeredToKey,
  ownerKey,
  removedKey,
  unsureKey,
  vouchedKey,
  type Area,
  type AreaStorage,
  isVouched,
} from "../lib/area.ts";
import { isLearnedIn, keysIn } from "../lib/area-owners.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { askedOwnerKey } from "./lazy-sync.ts";
import { recordKey, type AreaRecord, type AreaRecordOptions } from "./area-record.ts";
import { parseClaims, type Claims } from "./claims.parse.ts";
import { noteArea, type OldDatabase } from "./delete-old-areas.ts";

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

/** Progress that somebody made here while nobody was signed in, and that nobody has claimed. */
export interface UnclaimedQuestion {
  readonly found: UnclaimedProgress;
  /** Whether it lies among the progress of the person who is asked, as after their session had ended. */
  readonly isAmongOwn?: boolean;
  /** Takes it into the account of whoever is signed in. After it the app must load anew. */
  readonly yes: () => Promise<void>;
  /** It is not theirs. They are never asked about it again, unless more is there, but Settings still offers it. */
  readonly no: () => Promise<void>;
  /** Closed without an answer. */
  readonly later: () => Promise<void>;
}

/**
 * Looks for progress of nobody to ask the person who is signed in about. `undefined` when there is none, when it
 * holds no opened and no saved phrase, or when they have answered. The rules are in ADR-0008, "Each owner has an
 * area in the browser". A yes is `Claim` of `specs/tla/AccountAreas.tla`.
 */
export async function findUnclaimed(
  options: UnclaimedOptions,
): Promise<UnclaimedQuestion | undefined> {
  const { openAll, session, today } = options;
  const learnerId = session.read()?.learnerId;
  if (learnerId === undefined || !isTheirs(options)) return undefined;
  for (const prefix of areasToOffer(options)) {
    const before = parseClaims(openAll().getItem(prefix + claimsKey))[learnerId];
    const isSame = before?.opened === openedIn(openAll(), prefix).length;
    if (isSame && isAnswered(before, today())) continue;
    const question = await questionAbout(options, prefix).catch(() => undefined);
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
  if (!isTheirs(options)) return [];
  const questions: UnclaimedQuestion[] = [];
  for (const prefix of areasToOffer(options)) {
    const question = await questionAbout(options, prefix).catch(() => undefined);
    if (question !== undefined) questions.push(question);
  }
  return questions;
}

async function questionAbout(
  options: UnclaimedOptions,
  prefix: string,
): Promise<UnclaimedQuestion | undefined> {
  const { openAll, session, today } = options;
  const signedIn = session.read();
  if (signedIn === null) return undefined;
  let found: UnclaimedProgress | undefined;
  await options.inAreaTurn(async () => {
    if (!isOfNobody(openAll(), prefix)) return;
    const { entries } = await noteArea(options, prefix);
    const isOffered = openAll().getItem(prefix + offeredToKey) !== null;
    if (isOffered && isAllKnown(options, entries)) {
      openAll().setItem(prefix + removedKey, "1");
      return;
    }
    const known = isOffered ? knownHere(options) : undefined;
    const saved = savedIn(entries).filter((id) => known?.saved.has(id) !== true);
    const opened = openedIn(openAll(), prefix).filter((id) => known?.opened.has(id) !== true);
    found = { opened: opened.length, saved: saved.length };
  });
  if (found === undefined || found.opened + found.saved === 0) return undefined;
  const { learnerId } = signedIn;
  const answer = (what: Claim["answer"]) =>
    options.inAreaTurn(async () => {
      if (isTheirs(options) && session.read()?.learnerId === learnerId)
        noteAnswer(openAll(), prefix, learnerId, what, today());
    });
  return {
    found,
    async yes() {
      await options.openOwn();
      await options.inAreaTurn(() => take(options, prefix));
    },
    no: () => answer("no"),
    later: () => answer("later"),
  };
}

/** Holds the answers in the area that they are about, by account. So they last longer than the area of that person. */
export const claimsKey = "streetthai.claims.v1";

type Claim = Claims[string];

/** Notes that the progress in an area of nobody is not of this person. */
export function noteNo(all: AreaStorage, prefix: string, learnerId: string, today: string): void {
  noteAnswer(all, prefix, learnerId, "no", today);
}

function noteAnswer(
  all: AreaStorage,
  prefix: string,
  learnerId: string,
  answer: Claim["answer"],
  day: string,
): void {
  const claims = parseClaims(all.getItem(prefix + claimsKey));
  const opened = openedIn(all, prefix).length;
  const before = claims[learnerId]?.opened === opened ? claims[learnerId] : undefined;
  const closings = (before?.closings ?? 0) + (answer === "later" ? 1 : 0);
  const next: Claims = { ...claims, [learnerId]: { answer, day, closings, opened } };
  all.setItem(prefix + claimsKey, JSON.stringify(next));
}

/** So often the question comes when it is only closed. */
const mostClosings = 2;

/**
 * Whether the question stays away today. An answer is about the phrases that were opened then: their number is read
 * without the database, which would otherwise open at each start after a no.
 */
function isAnswered(claim: Claim | undefined, today: string): boolean {
  if (claim === undefined) return false;
  return claim.answer === "no" || claim.closings >= mostClosings || claim.day === today;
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

function knownHere({ area, openAll }: UnclaimedOptions) {
  const all = openAll();
  return {
    opened: new Set(openedIn(all, area.prefix())),
    saved: new Set(savedIn(recordHere({ area, openAll })?.entries ?? new Map())),
  };
}

/** Whether the person who is asked has all of it, as after a yes whose deletion stopped half-way. It can go then. */
function isAllKnown(options: UnclaimedOptions, entries: DeviceRecord["entries"]): boolean {
  const own = recordHere(options);
  if (own === undefined) return false;
  const facts = [...entries.values()].flatMap((entry) => (entry.kind === "choice" ? [] : [entry]));
  return noteFacts(own, facts, options.today()) === own;
}

function recordHere({ area, openAll }: Pick<UnclaimedOptions, "area" | "openAll">) {
  return parseDeviceRecord(openAll().getItem(area.prefix() + recordKey));
}

function openedIn(all: AreaStorage, prefix: string): readonly string[] {
  const ids = parsePlaces(all.getItem(prefix + placesKey))?.opened ?? [];
  return [...new Set(ids.map((id) => currentPhraseId(id)))];
}

function savedIn(entries: DeviceRecord["entries"]): readonly string[] {
  const ids = [...entries.values()].flatMap((entry) =>
    entry.kind === "save" && !entry.isRemoved ? currentPhraseId(entry.phraseId) : [],
  );
  return [...new Set(ids)];
}

/**
 * Copies first and marks the other area only then, so that a stop in between loses nothing: the question comes once
 * more, and what was copied is known by its ids.
 */
async function take(options: UnclaimedOptions, prefix: string): Promise<void> {
  const { area, openAll, record } = options;
  if (!isTheirs(options) || !areasToOffer(options).includes(prefix)) return;
  const noted = await noteArea(options, prefix);
  if (!isTheirs(options)) return;
  copyWhatIsMissing(openAll(), prefix, area.prefix());
  await record.take(noted, () => isTheirs(options));
  openAll().setItem(prefix + offeredToKey, area.openStorage().getItem(ownerKey) ?? "");
  openAll().setItem(prefix + removedKey, "1");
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
  unsureKey,
  recordKey,
  claimsKey,
  askedOwnerKey,
  lastAccessKey,
]);
