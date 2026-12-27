import { writeDeviceRecord, type DeviceRecord, type HeldEntry } from "@streetthai/progress";
import { sessionKey, type LearnerSession, type SessionStore } from "../billing/session-store.ts";
import type { UnclaimedProgress } from "../features/account/claim-sheet.tsx";
import {
  areaKey,
  databaseBehind,
  isVouched,
  offeredToKey,
  ownerKey,
  removedKey,
  storageBehind,
  unsureKey,
  vouch,
  type AreaStorage,
} from "../lib/area.ts";
import { beforeLearning, type SharedBrowser } from "../lib/area-owners.ts";
import type { InTurn } from "../lib/in-turn.ts";
import {
  createAreaRecord,
  recordKey,
  type AreaRecord,
  type AreaRecordOptions,
} from "./area-record.ts";
import type { OldDatabase } from "./delete-old-areas.ts";
import { noteNo } from "./unclaimed.ts";

export interface OwnProgressOptions
  extends
    Pick<SharedBrowser, "area" | "openAll" | "newName">,
    Pick<AreaRecordOptions, "today" | "newId"> {
  readonly session: Pick<SessionStore, "read">;
  readonly record: Pick<AreaRecord, "look">;
  readonly inAreaTurn: InTurn;
  readonly inSavedTurn: InTurn;
  readonly openDatabase: (name: string) => Promise<OldDatabase>;
}

/**
 * Whether everything in the area of this tab was learned by the person who is signed in. The app knows it while one
 * sign-in lasts. Before the first one anybody can have learned here, and so can somebody before another one: after a
 * session had ended, or in a tab with an older version. What is new since the last time that the app knew it is then asked about, and until there
 * is an answer nothing is sent. ADR-0008, "Each owner has an area in the browser". The steps are `Look`, `SayYes` and
 * `SayNo` of `specs/tla/AccountAreas.tla`.
 */
export interface OwnProgress {
  /** Answers `true` also when nothing is new, and then it is known from now on. */
  isAllTheirs(): Promise<boolean>;
  /** What is new, to ask about. `undefined` when nothing is. */
  find(): Promise<OwnQuestion | undefined>;
}

/** An answer counts only for the sign-in that was asked, because more can be new after another. */
export interface OwnQuestion {
  readonly found: UnclaimedProgress;
  yes(): Promise<void>;
  /**
   * Gives the person a new area with what was known before. What is new stays in an area of nobody, unseen, until
   * somebody says that it is theirs. After it the app must load anew.
   */
  no(): Promise<void>;
}

export function createOwnProgress(options: OwnProgressOptions): OwnProgress {
  const { area, openAll, newName, session, record, inAreaTurn, inSavedTurn, today, newId } =
    options;

  /** The person who is signed in in the current area, when it is theirs. */
  function signedInHere() {
    const signedIn = session.read();
    const storage = area.openStorage();
    const isTheirs =
      signedIn !== null &&
      storage.getItem(ownerKey) === signedIn.learnerId &&
      storage.getItem(unsureKey) === null &&
      (openAll().getItem(areaKey) ?? "") === area.prefix();
    return isTheirs ? signedIn : null;
  }

  async function find(): Promise<OwnQuestion | undefined> {
    const asked = signedInHere();
    if (asked === null || isVouched(area.openStorage(), asked.token)) return undefined;
    const { kept, now } = await record.look();
    const stillHere = () => {
      const signedIn = signedInHere();
      return signedIn?.token === asked.token ? signedIn : undefined;
    };
    const found = newSince(kept, now);
    if (found === undefined) {
      if (stillHere() !== undefined) vouch(area.openStorage(), asked.token);
      return undefined;
    }
    return {
      found,
      yes: () =>
        inAreaTurn(async () => {
          if (stillHere() === undefined) throw new RangeError("somebody else is signed in now");
          vouch(area.openStorage(), asked.token);
        }),
      no: () =>
        inAreaTurn(async () => {
          const signedIn = stillHere();
          if (signedIn === undefined) return;
          if (isVouched(area.openStorage(), asked.token))
            throw new RangeError("another tab has said yes");
          await partFrom(signedIn);
        }),
    };
  }

  async function partFrom(signedIn: LearnerSession): Promise<void> {
    const all = openAll();
    const from = area.prefix();
    const { kept, now } = await record.look();
    const to = `area-${newName()}:`;
    for (const name of beforeLearning) {
      const value = all.getItem(from + name);
      if (value !== null) all.setItem(to + name, value);
    }
    if (kept === undefined) {
      noteNo(all, from, signedIn.learnerId, today());
    } else {
      await fill(to, kept.entries);
      const share = shareOfOthers(kept.entries, now.entries);
      if (share.size > 0) {
        const theirs = `area-${newName()}:`;
        await fill(theirs, share);
        noteNo(all, theirs, signedIn.learnerId, today());
      }
    }
    all.setItem(to + ownerKey, signedIn.learnerId);
    vouch(storageBehind(all, to), signedIn.token);
    all.setItem(to + sessionKey, JSON.stringify(signedIn));
    all.setItem(areaKey, to);
    all.removeItem(from + sessionKey);
    all.removeItem(from + ownerKey);
    if (kept !== undefined) giveUp(all, from, now, signedIn.learnerId);
  }

  return {
    find,
    async isAllTheirs() {
      const signedIn = signedInHere();
      if (signedIn === null) return false;
      return isVouched(area.openStorage(), signedIn.token) || (await find()) === undefined;
    },
  };

  async function fill(prefix: string, entries: DeviceRecord["entries"]): Promise<void> {
    const { memoryBank, close } = await options.openDatabase(databaseBehind(prefix));
    try {
      const openStorage = () => storageBehind(openAll(), prefix);
      const openMemoryBank = async () => memoryBank;
      const next = createAreaRecord({
        openStorage,
        openMemoryBank,
        inTurn: inSavedTurn,
        today,
        newId,
      });
      await next.take({ entries });
    } finally {
      await close();
    }
  }
}

/** All of it is in the two new areas. Something that was learned here meanwhile is still found: `isAllTaken`. */
function giveUp(all: AreaStorage, prefix: string, now: DeviceRecord, learnerId: string): void {
  all.setItem(prefix + recordKey, writeDeviceRecord(now));
  all.setItem(prefix + offeredToKey, learnerId);
  all.setItem(prefix + removedKey, "1");
}

/**
 * What somebody learned since the record was kept. The offer of a day and the polite word are not learned: the app
 * makes the first by itself, and the second is a setting that everybody sees.
 */
export function newSince(
  kept: DeviceRecord | undefined,
  now: DeviceRecord,
): UnclaimedProgress | undefined {
  const opened = new Set<string>();
  const saved = new Set<string>();
  let isAnythingNew = false;
  for (const [name, entry] of now.entries) {
    if (!isLearned(entry) || isSame(entry, kept?.entries.get(name))) continue;
    if (kept === undefined && entry.kind === "save" && entry.isRemoved) continue;
    isAnythingNew = true;
    if (entry.kind === "save" && !entry.isRemoved) saved.add(entry.phraseId);
    else if (entry.kind === "phrase" || entry.kind === "line") opened.add(entry.id);
  }
  if (!isAnythingNew) return undefined;
  return { opened: opened.size, saved: saved.size, phrases: [...new Set([...saved, ...opened])] };
}

/**
 * What an area of nobody gets after a no: what is new, without what the record knew about the same phrase. What the
 * other person took away from the owner, such as a save, only goes.
 */
export function shareOfOthers(
  kept: DeviceRecord["entries"],
  now: DeviceRecord["entries"],
): DeviceRecord["entries"] {
  return new Map(
    [...now].flatMap(([name, entry]): readonly (readonly [string, HeldEntry])[] => {
      const before = kept.get(name);
      if (!isLearned(entry) || isSame(entry, before)) return [];
      const share = without(entry, before);
      return share === undefined ? [] : [[name, share]];
    }),
  );
}

function without(entry: HeldEntry, before: HeldEntry | undefined): HeldEntry | undefined {
  if (entry.kind === "save") return entry.isRemoved ? undefined : entry;
  if (entry.kind === "choice") return entry.value === "no" ? undefined : entry;
  if (entry.kind === "phrase" && before?.kind === "phrase")
    return {
      ...entry,
      isHeard: entry.isHeard && !before.isHeard,
      isBuilt: entry.isBuilt && !before.isBuilt,
      isStarted: entry.isStarted && !before.isStarted,
    };
  if (entry.kind === "line" && before?.kind === "line") {
    const days = entry.days.filter((day) => !before.days.includes(day));
    return days.length === 0 ? undefined : { ...entry, days, before: [] };
  }
  return entry;
}

function isLearned(entry: HeldEntry): boolean {
  return entry.kind !== "offer" && !(entry.kind === "choice" && entry.id === "polite-word");
}

function isSame(entry: HeldEntry, before: HeldEntry | undefined): boolean {
  return JSON.stringify(entry) === JSON.stringify(before);
}
