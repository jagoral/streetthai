import type { DeviceRecord, HeldEntry } from "@streetthai/progress";
import { sessionKey, type LearnerSession, type SessionStore } from "../billing/session-store.ts";
import type { UnclaimedProgress } from "../features/account/claim-sheet.tsx";
import {
  areaKey,
  databaseBehind,
  isVouched,
  offeredToKey,
  ownerKey,
  storageBehind,
  unsureKey,
  vouch,
} from "../lib/area.ts";
import { beforeLearning, type SharedBrowser } from "../lib/area-owners.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { createAreaRecord, type AreaRecord, type AreaRecordOptions } from "./area-record.ts";
import type { OldDatabase } from "./delete-old-areas.ts";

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
 * sign-in lasts. After another one, somebody else may have learned here meanwhile: after a session had ended, or in a
 * tab with an older version. What is new since the last time that the app knew it is then asked about, and until there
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
   * Gives the person a new area with what was known before. The old one stays without an owner, unseen, and only this
   * person is offered it again. After it the app must load anew.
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
          if (signedIn !== undefined) await partFrom(signedIn);
        }),
    };
  }

  async function partFrom(signedIn: LearnerSession): Promise<void> {
    const all = openAll();
    const from = area.prefix();
    const { kept } = await record.look();
    const to = `area-${newName()}:`;
    all.setItem(to + ownerKey, signedIn.learnerId);
    for (const name of beforeLearning) {
      const value = all.getItem(from + name);
      if (value !== null) all.setItem(to + name, value);
    }
    if (kept !== undefined) await fill(to, kept);
    vouch(storageBehind(all, to), signedIn.token);
    all.setItem(from + offeredToKey, signedIn.learnerId);
    all.setItem(to + sessionKey, JSON.stringify(signedIn));
    all.setItem(areaKey, to);
    all.removeItem(from + sessionKey);
    all.removeItem(from + ownerKey);
  }

  return {
    find,
    async isAllTheirs() {
      const signedIn = signedInHere();
      if (signedIn === null) return false;
      return isVouched(area.openStorage(), signedIn.token) || (await find()) === undefined;
    },
  };

  async function fill(prefix: string, known: DeviceRecord): Promise<void> {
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
      await next.take(known);
    } finally {
      await close();
    }
  }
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
    if (entry.kind === "offer" || entry.kind === "choice") continue;
    if (JSON.stringify(entry) === JSON.stringify(kept?.entries.get(name))) continue;
    if (kept === undefined && entry.kind === "save" && entry.isRemoved) continue;
    isAnythingNew = true;
    if (entry.kind === "save") saved.add(entry.phraseId);
    else if (isOfPhrase(entry)) opened.add(entry.id);
  }
  return isAnythingNew ? { opened: opened.size, saved: saved.size } : undefined;
}

function isOfPhrase({ kind }: HeldEntry): boolean {
  return kind === "phrase" || kind === "line";
}
