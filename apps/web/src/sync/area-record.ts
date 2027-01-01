import type { MemoryBank, SavedDocument } from "@streetthai/db";
import {
  markSavesShown,
  newDeviceRecord,
  nextRequest,
  noteFacts,
  noteSaves,
  parseDeviceRecord,
  receiveAnswer,
  savesToShow,
  writeDeviceRecord,
  type DeviceAnswer,
  type DeviceFact,
  type DeviceRecord,
  type ProgressRequest,
} from "@streetthai/progress";
import { createSavedNotes } from "../features/saved/saved-notes.ts";
import { settle } from "../features/saved/saved-store.ts";
import type { AreaStorage } from "../lib/area.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { openedIn, readFacts, writeStores } from "./area-stores.ts";
import { noteDays } from "./days-of-areas.ts";
import { underTodaysIds } from "./todays-ids.ts";

export interface AreaRecordOptions {
  readonly openStorage: () => AreaStorage;
  readonly openMemoryBank: () => Promise<SyncedBank>;
  /** The turns that taps on Save take too. It must reject where there are none, because then a tap could come between. */
  readonly inTurn: InTurn;
  readonly today: () => string;
  /** A random id. */
  readonly newId: () => string;
}

/** The part of the Memory Bank that an exchange needs. */
export type SyncedBank = Pick<MemoryBank, "documents" | "change" | "remove" | "restore">;

/**
 * The record of an area together with everything that it speaks of: the stores and the Memory Bank. ADR-0008,
 * "Progress follows the account", has the order of the steps, and `specs/tla/SavedSync.tla` is the model.
 */
export interface AreaRecord {
  /**
   * Notes what is new in the area, and answers what to send. `mayNote` is asked in the moment of the writing: when it
   * says no, nothing is noted, and it rejects with `AreaLeftError`. `whenNoted` is called in the same moment, so that
   * nothing can be learned in between.
   */
  note(mayNote?: () => boolean, whenNoted?: () => void): Promise<ProgressRequest>;
  /** The same without writing it down: the record as it was kept, with the ids of today, and as it would be now. */
  look(): Promise<LookedAt>;
  /** Joins the answer to a request of `note`, and shows it in the area. Answers the record as it is now. */
  receive(
    sent: ProgressRequest,
    answer: DeviceAnswer,
    mayNote?: () => boolean,
  ): Promise<DeviceRecord>;
  /**
   * Notes what another area knows as learned in this one, and shows it here. It waits to be sent. A choice that was
   * made here stays.
   */
  take(other: Pick<DeviceRecord, "entries">, mayNote?: () => boolean): Promise<DeviceRecord>;
}

export interface LookedAt {
  /** `undefined` when nothing was ever noted here. */
  readonly kept: DeviceRecord | undefined;
  readonly now: DeviceRecord;
}

/**
 * The same turns as `inTurnAcrossTabs`, for work that must not run without them. It rejects where the browser gives
 * no locks.
 */
export function onlyInTurn(name: string, openLocks = () => navigator.locks): InTurn {
  return async (work) => {
    await openLocks().request(name, work);
  };
}

/** Whoever began the work is no longer signed in here, so nothing was noted for them. */
export class AreaLeftError extends Error {
  override readonly name = "AreaLeftError";
}

/** Holds the record of the area. */
export const recordKey = "streetthai.progress-record.v1";

export function createAreaRecord(options: AreaRecordOptions): AreaRecord {
  const { openStorage, inTurn, today, newId } = options;
  const notes = createSavedNotes(openStorage);

  function keep(record: DeviceRecord): void {
    const storage = openStorage();
    storage.setItem(recordKey, writeDeviceRecord(record));
    noteDays(storage);
  }

  /** Reads the Memory Bank, and again when somebody has tapped Save meanwhile. What follows must happen in one go, without an `await`: nothing may change a store then. */
  async function bankOf(memoryBank: SyncedBank): Promise<readonly SavedDocument[]> {
    let documents: readonly SavedDocument[] = [];
    do {
      const waiting = notes.left();
      await settle(memoryBank, waiting);
      notes.drop(waiting);
      documents = await memoryBank.documents();
    } while (notes.left().length > 0);
    return documents;
  }

  function notedWith(bank: readonly SavedDocument[], known?: DeviceRecord) {
    const storage = openStorage();
    const day = today();
    const kept = known ?? parseDeviceRecord(storage.getItem(recordKey)) ?? newDeviceRecord(newId());
    const withSaves = noteSaves(kept, bank, newId, day);
    return { storage, day, record: noteFacts(withSaves, readFacts(storage, kept, day), day) };
  }

  /** Joins something with the area as it is now, and shows the result in it. */
  async function joined(
    join: (record: DeviceRecord, day: string) => DeviceRecord,
    mayNote = always,
  ): Promise<DeviceRecord> {
    const memoryBank = await options.openMemoryBank();
    let shown: DeviceRecord | undefined;
    await inTurn(async () => {
      const bank = await bankOf(memoryBank);
      if (!mayNote()) throw new AreaLeftError();
      const { storage, day, record } = notedWith(bank);
      const next = join(record, day);
      writeStores(storage, next, day);
      keep(next);
      await memoryBank.change(savesToShow(next, bank));
      shown = markSavesShown(next);
      keep(shown);
    });
    if (shown === undefined) throw new RangeError("the turn ended before the area was joined");
    return shown;
  }

  return {
    async note(mayNote = always, whenNoted = () => {}) {
      const memoryBank = await options.openMemoryBank();
      let request: ProgressRequest | undefined;
      await inTurn(async () => {
        const bank = await bankOf(memoryBank);
        if (!mayNote()) throw new AreaLeftError();
        const { record } = notedWith(bank);
        keep(record);
        whenNoted();
        request = nextRequest(record);
      });
      if (request === undefined) throw new RangeError("the turn ended before the area was noted");
      return request;
    },
    async look() {
      const memoryBank = await options.openMemoryBank();
      let looked: LookedAt | undefined;
      await inTurn(async () => {
        const bank = await bankOf(memoryBank);
        const known = parseDeviceRecord(openStorage().getItem(recordKey));
        const kept = known && underTodaysIds(known, openedIn(openStorage()), today());
        const { record } = notedWith(bank, kept);
        looked = { kept, now: record };
      });
      if (looked === undefined)
        throw new RangeError("the turn ended before the area was looked at");
      return looked;
    },
    receive: ({ entries }, answer, mayNote) =>
      joined((record, day) => receiveAnswer(record, entries, answer, day), mayNote),
    take: (other, mayNote) =>
      joined((record, day) => {
        const facts = [...other.entries].flatMap(([name, entry]): readonly DeviceFact[] =>
          entry.kind === "choice" && record.entries.has(name) ? [] : [entry],
        );
        return noteFacts(record, facts, day);
      }, mayNote),
  };
}

const always = () => true;
