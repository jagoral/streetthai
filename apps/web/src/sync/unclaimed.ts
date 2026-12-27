import { currentPhraseId } from "@streetthai/content";
import { parseDeviceRecord, type DeviceRecord } from "@streetthai/progress";
import type { SessionStore } from "../billing/session-store.ts";
import { sessionKey } from "../billing/session-store.ts";
import { lastAccessKey } from "../billing/last-access.ts";
import type { UnclaimedProgress } from "../features/account/claim-sheet.tsx";
import { noteKeyPrefix } from "../features/saved/saved-notes.ts";
import { parsePlaces } from "../features/topics/places.parse.ts";
import { placesKey } from "../features/topics/places.ts";
import {
  areaKey,
  databaseBehind,
  ownerKey,
  removedKey,
  storageBehind,
  type Area,
  type AreaStorage,
} from "../lib/area.ts";
import type { InTurn } from "../lib/in-turn.ts";
import {
  createAreaRecord,
  recordKey,
  type AreaRecord,
  type AreaRecordOptions,
} from "./area-record.ts";
import { parseClaims, type Claims } from "./claims.parse.ts";
import { keysIn, keysOf, type OldDatabase } from "./delete-old-areas.ts";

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
}

/** Progress that somebody made here while nobody was signed in, and that nobody has claimed. */
export interface UnclaimedQuestion {
  readonly found: UnclaimedProgress;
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
  const { area, openAll, today } = options;
  if (!isTheirs(options)) return undefined;
  const claims = parseClaims(area.openStorage().getItem(claimsKey));
  for (const prefix of areasOfNobody(openAll())) {
    const before = claims[prefix];
    const isSame = before?.opened === openedIn(openAll(), prefix);
    if (isSame && isAnswered(before, today())) continue;
    const question = await questionAbout(options, prefix);
    if (question !== undefined) return question;
  }
  return undefined;
}

/** All progress of nobody that the person who is signed in may still claim, also after a no: the way back for Settings. */
export async function findAllUnclaimed(
  options: UnclaimedOptions,
): Promise<readonly UnclaimedQuestion[]> {
  if (!isTheirs(options)) return [];
  const questions: UnclaimedQuestion[] = [];
  for (const prefix of areasOfNobody(options.openAll())) {
    const question = await questionAbout(options, prefix);
    if (question !== undefined) questions.push(question);
  }
  return questions;
}

async function questionAbout(
  options: UnclaimedOptions,
  prefix: string,
): Promise<UnclaimedQuestion | undefined> {
  const { area, openAll, today } = options;
  const opened = openedIn(openAll(), prefix);
  const found = { opened, saved: savedIn(await noteArea(options, prefix)) };
  if (found.opened + found.saved === 0) return undefined;
  const answer = (what: "no" | "later") =>
    options.inAreaTurn(async () => {
      if (!isTheirs(options)) return;
      const claims = parseClaims(area.openStorage().getItem(claimsKey));
      const before = claims[prefix]?.opened === opened ? claims[prefix] : undefined;
      const closings = (before?.closings ?? 0) + (what === "later" ? 1 : 0);
      const next: Claims = {
        ...claims,
        [prefix]: { answer: what, day: today(), closings, opened },
      };
      area.openStorage().setItem(claimsKey, JSON.stringify(next));
    });
  return {
    found,
    yes: () => options.inAreaTurn(() => take(options, prefix)),
    no: () => answer("no"),
    later: () => answer("later"),
  };
}

/** Holds the answers in the area of the person who gave them. */
export const claimsKey = "streetthai.claims.v1";

type Claim = Claims[string];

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

/** Whether this tab is in the current area, and that one belongs to whoever is signed in. */
function isTheirs({ area, openAll, session }: UnclaimedOptions): boolean {
  const learnerId = session.read()?.learnerId;
  return (
    learnerId !== undefined &&
    area.openStorage().getItem(ownerKey) === learnerId &&
    (openAll().getItem(areaKey) ?? "") === area.prefix()
  );
}

function areasOfNobody(all: AreaStorage): readonly string[] {
  const prefixes = new Set(keysOf(all).map((key) => /^area-[^:]+:/.exec(key)?.[0] ?? ""));
  return [...prefixes].filter((prefix) => isOfNobody(all, prefix));
}

function isOfNobody(all: AreaStorage, prefix: string): boolean {
  const isLearnedIn = keysIn(all, prefix).some(
    (key) => key === prefix + placesKey || key.startsWith(prefix + noteKeyPrefix),
  );
  return (
    isLearnedIn &&
    (all.getItem(areaKey) ?? "") !== prefix &&
    all.getItem(prefix + ownerKey) === null &&
    all.getItem(prefix + removedKey) === null
  );
}

/** Notes everything in another area in the record of that area, whose ids stay the same when it is noted again. */
async function noteArea(options: UnclaimedOptions, prefix: string): Promise<DeviceRecord> {
  const { openAll, inSavedTurn, today, newId } = options;
  const openStorage = () => storageBehind(openAll(), prefix);
  const database = await options.openDatabase(databaseBehind(prefix));
  try {
    const other = createAreaRecord({
      openStorage,
      openMemoryBank: async () => database.memoryBank,
      inTurn: inSavedTurn,
      today,
      newId,
    });
    await other.note();
  } finally {
    await database.close();
  }
  const noted = parseDeviceRecord(openStorage().getItem(recordKey));
  if (noted === undefined) throw new RangeError("the area has no record after it was noted");
  return noted;
}

function openedIn(all: AreaStorage, prefix: string): number {
  const ids = parsePlaces(all.getItem(prefix + placesKey))?.opened ?? [];
  return new Set(ids.map((id) => currentPhraseId(id))).size;
}

function savedIn({ entries }: DeviceRecord): number {
  const ids = [...entries.values()].flatMap((entry) =>
    entry.kind === "save" && !entry.isRemoved ? currentPhraseId(entry.phraseId) : [],
  );
  return new Set(ids).size;
}

/**
 * Copies first and marks the other area only then, so that a stop in between loses nothing: the question comes once
 * more, and what was copied is known by its ids.
 */
async function take(options: UnclaimedOptions, prefix: string): Promise<void> {
  const { area, openAll, record } = options;
  if (!isTheirs(options) || !isOfNobody(openAll(), prefix)) return;
  const noted = await noteArea(options, prefix);
  copyWhatIsMissing(openAll(), prefix, area.prefix());
  await record.take(noted);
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

/** What says something about an area or an account and nothing about what somebody learned. */
const ofOneArea: ReadonlySet<string> = new Set([
  sessionKey,
  ownerKey,
  removedKey,
  recordKey,
  claimsKey,
  lastAccessKey,
]);
