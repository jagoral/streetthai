import { writeDeviceRecord, type DeviceRecord } from "@streetthai/progress";
import {
  sessionKey,
  type LearnerSession,
  type NoteLast,
  type SessionStore,
} from "../billing/session-store.ts";
import {
  areaKey,
  databaseBehind,
  guestsFirstKey,
  isVouched,
  leaveToOwner,
  onlyOwnerKey,
  offeredToKey,
  ownerKey,
  removedKey,
  storageBehind,
  vouch,
  type AreaStorage,
} from "../lib/area.ts";
import type { UnclaimedProgress } from "../features/account/claim-sheet.tsx";
import {
  AnsweredElsewhereError,
  MoreLearnedError,
} from "../features/account/answered-elsewhere.ts";
import { beforeLearning, type SharedBrowser } from "../lib/area-owners.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { PaymentOpenError } from "../lib/payment-hold.ts";
import {
  AreaLeftError,
  recordKey,
  type AreaRecord,
  type AreaRecordOptions,
} from "./area-record.ts";
import type { OldDatabase } from "./delete-old-areas.ts";
import { copyDays, hasNewDaysIn } from "./days-of-areas.ts";
import { comesAlong, onlyAboutThem } from "./entered.ts";
import { beginArea, fillArea } from "./new-area.ts";
import { isMoreThan, newSince, shareOfOthers } from "./new-since.ts";
import { noteNo, type UnclaimedQuestion } from "./unclaimed.ts";

export interface OwnProgressOptions
  extends
    Pick<SharedBrowser, "area" | "openAll" | "newName">,
    Pick<AreaRecordOptions, "today" | "newId"> {
  readonly session: Pick<SessionStore, "read">;
  readonly record: Pick<AreaRecord, "look" | "note">;
  readonly inAreaTurn: InTurn;
  readonly inSavedTurn: InTurn;
  readonly openDatabase: (name: string) => Promise<OldDatabase>;
  /** Notes the Pass that this device knows in the database with this name too, so that it opens without a signal. */
  readonly copyPass: (name: string) => Promise<void>;
  /** Whether a payment is open in any tab. */
  readonly isPaying: () => Promise<boolean>;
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
  /**
   * What is new, to ask about. `undefined` when nothing is. An answer counts only for the sign-in that was asked, because
   * more can be new after another. A no gives the person a new area with what was known before. What is new stays in an
   * area of nobody, unseen, until somebody says that it is theirs.
   */
  find(): Promise<UnclaimedQuestion | undefined>;
  /**
   * Before it calls `end`, it notes what the person who is signed in has learned here, when it is known that all of it is
   * theirs. Otherwise it only calls it, because then it is asked about.
   */
  readonly noteLast: NoteLast;
}

export function createOwnProgress(options: OwnProgressOptions): OwnProgress {
  const { area, openAll, session, record, inAreaTurn } = options;

  /** The person who is signed in in the current area, when it is theirs. */
  function signedInHere() {
    const signedIn = session.read();
    const storage = area.openStorage();
    const isTheirs =
      signedIn !== null &&
      storage.getItem(ownerKey) === signedIn.learnerId &&
      (openAll().getItem(areaKey) ?? "") === area.prefix();
    return isTheirs ? signedIn : null;
  }

  /** What is new since it was last known that all of it is theirs. */
  async function lookForNew(): Promise<UnclaimedProgress | undefined> {
    const { kept, now } = await record.look();
    const learned = newSince(kept?.entries, now.entries);
    if (learned === undefined && hasNewDaysIn(area.openStorage(), "")) return onlyAboutThem;
    if (kept !== undefined) return learned;
    if (learned === undefined) return enteredBefore(area.openStorage());
    return { ...learned, ...(comesAlong(area.openStorage(), "") && { hasNameToo: true }) };
  }

  async function refuseWhenMore(shown: UnclaimedProgress): Promise<void> {
    if (isMoreThan(shown, await lookForNew()))
      throw new MoreLearnedError("another tab has learned something");
  }

  async function find(): Promise<UnclaimedQuestion | undefined> {
    const asked = signedInHere();
    if (asked === null || isVouched(area.openStorage(), asked.token)) return undefined;
    const stillHere = () => {
      const signedIn = signedInHere();
      return signedIn?.token === asked.token ? signedIn : undefined;
    };
    const found = await lookForNew();
    if (found === undefined) {
      if (stillHere() !== undefined) {
        vouch(area.openStorage(), asked.token);
        area.openStorage().removeItem(onlyOwnerKey);
      }
      return undefined;
    }
    return {
      found,
      account: asked.email,
      yes: () =>
        inAreaTurn(async () => {
          if (stillHere() === undefined) throw new RangeError("somebody else is signed in now");
          if (!isVouched(area.openStorage(), asked.token)) await refuseWhenMore(found);
          if (stillHere() === undefined) throw new RangeError("somebody else is signed in now");
          vouch(area.openStorage(), asked.token);
          for (const key of [guestsFirstKey, onlyOwnerKey]) area.openStorage().removeItem(key);
          await record.note(() => stillHere() !== undefined).catch(onlyWhenLeft);
        }),
      no: () =>
        inAreaTurn(async () => {
          const signedIn = stillHere();
          if (signedIn === undefined) return;
          if (isVouched(area.openStorage(), asked.token))
            throw new AnsweredElsewhereError("another tab has said yes");
          if (await options.isPaying()) throw new PaymentOpenError();
          await refuseWhenMore(found);
          await partFrom(signedIn);
        }),
    };
  }

  /** Until the last moment the new areas are marked as removed. So after a stop nobody is asked about a half of them. */
  async function partFrom(signedIn: LearnerSession): Promise<void> {
    const all = openAll();
    const from = area.prefix();
    const { kept, now } = await record.look();
    const to = beginArea(options, signedIn.learnerId);
    let theirs: string | undefined;
    for (const name of beforeLearning) {
      const value = all.getItem(from + name);
      if (value !== null) all.setItem(to + name, value);
    }
    if (kept !== undefined) {
      copyDays(all, from, to, "noted");
      await fillArea(options, to, kept.entries);
      const share = shareOfOthers(kept.entries, now.entries);
      if (share.size > 0 || hasNewDaysIn(all, from)) {
        theirs = beginArea(options, signedIn.learnerId);
        copyDays(all, from, theirs, "new");
        await fillArea(options, theirs, share);
        noteNo(all, theirs, signedIn.learnerId);
      }
    }
    await options.copyPass(databaseBehind(to)).catch(() => undefined);
    if (await options.isPaying()) throw new PaymentOpenError();
    if (kept === undefined) noteNo(all, from, signedIn.learnerId);
    vouch(storageBehind(all, to), signedIn.token);
    all.setItem(to + sessionKey, JSON.stringify(signedIn));
    for (const mark of [ownerKey, removedKey])
      if (theirs !== undefined) all.removeItem(theirs + mark);
    all.removeItem(to + removedKey);
    all.setItem(areaKey, to);
    all.removeItem(from + sessionKey);
    if (kept !== undefined) giveUp(all, from, now, signedIn.learnerId);
    for (const key of [guestsFirstKey, onlyOwnerKey]) all.removeItem(from + key);
    all.removeItem(from + ownerKey);
  }

  return {
    find,
    async noteLast(end) {
      const signedIn = signedInHere();
      if (signedIn === null || !isVouched(area.openStorage(), signedIn.token)) return end();
      await record
        .note(
          () => signedInHere()?.token === signedIn.token,
          () => {
            area.openStorage().removeItem(onlyOwnerKey);
            end();
          },
        )
        .catch((error: unknown) => {
          if (error instanceof AreaLeftError) return;
          leaveToOwner(area, session);
          end();
        });
    },
    async isAllTheirs() {
      const signedIn = signedInHere();
      if (signedIn === null) return false;
      return isVouched(area.openStorage(), signedIn.token) || (await find()) === undefined;
    },
  };
}

/**
 * A name, a country, a work or a talk at the drinks stall that somebody left before the first sign-in here. It never
 * travels, but whoever signs in would see it as their own.
 */
function enteredBefore(storage: AreaStorage): UnclaimedProgress | undefined {
  if (storage.getItem(guestsFirstKey) === null) return undefined;
  return comesAlong(storage, "") ? onlyAboutThem : undefined;
}

/** What could not be noted now is noted at the next exchange, but not in an area that was left meanwhile. */
function onlyWhenLeft(error: unknown): void {
  if (error instanceof AreaLeftError) throw error;
}

/** All of it is in new areas. The owner goes after this, so that a full storage never offers it to anybody. Something that was learned here meanwhile is still found: `isAllTaken`. */
export function giveUp(
  all: AreaStorage,
  prefix: string,
  now: DeviceRecord,
  learnerId: string,
): void {
  all.setItem(prefix + offeredToKey, learnerId);
  all.setItem(prefix + removedKey, "1");
  all.setItem(prefix + recordKey, writeDeviceRecord(now));
}
