import type { MemoryBank } from "@streetthai/db";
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
import type { SettingStorage } from "../audio/click-sounds-setting.ts";
import { createSavedNotes, type NoteStorage } from "../features/saved/saved-notes.ts";
import { settle } from "../features/saved/saved-store.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { readFacts, writeStores } from "./area-stores.ts";

export interface AreaRecordOptions {
  readonly openStorage: () => SettingStorage & NoteStorage;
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
  /** Notes what is new in the area, and answers what to send. */
  note(): Promise<ProgressRequest>;
  /** The same without writing it down: the record as it was kept, and as it would be now. */
  look(): Promise<LookedAt>;
  /** Joins the answer to a request of `note`, and shows it in the area. Answers the record as it is now. */
  receive(sent: ProgressRequest, answer: DeviceAnswer): Promise<DeviceRecord>;
  /**
   * Notes what another area knows as learned in this one, and shows it here. It waits to be sent. A choice that was
   * made here stays.
   */
  take(other: Pick<DeviceRecord, "entries">): Promise<DeviceRecord>;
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

/** Holds the record of the area. */
export const recordKey = "streetthai.progress-record.v1";

export function createAreaRecord(options: AreaRecordOptions): AreaRecord {
  const { openStorage, inTurn, today, newId } = options;
  const notes = createSavedNotes(openStorage);

  function keep(record: DeviceRecord): void {
    openStorage().setItem(recordKey, writeDeviceRecord(record));
  }

  /** Everything after the Memory Bank was read happens in one go, so that no tap changes a store in between. */
  async function noted(memoryBank: SyncedBank) {
    const waiting = notes.left();
    await settle(memoryBank, waiting);
    notes.drop(waiting);
    const bank = await memoryBank.documents();
    const storage = openStorage();
    const day = today();
    const kept = parseDeviceRecord(storage.getItem(recordKey)) ?? newDeviceRecord(newId());
    const withSaves = noteSaves(kept, bank, newId, day);
    return { bank, storage, day, record: noteFacts(withSaves, readFacts(storage, kept, day), day) };
  }

  /** Joins something with the area as it is now, and shows the result in it. */
  async function joined(join: (record: DeviceRecord, day: string) => DeviceRecord) {
    const memoryBank = await options.openMemoryBank();
    let shown: DeviceRecord | undefined;
    await inTurn(async () => {
      const { bank, storage, day, record } = await noted(memoryBank);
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
    async note() {
      const memoryBank = await options.openMemoryBank();
      let request: ProgressRequest | undefined;
      await inTurn(async () => {
        const { record } = await noted(memoryBank);
        keep(record);
        request = nextRequest(record);
      });
      if (request === undefined) throw new RangeError("the turn ended before the area was noted");
      return request;
    },
    async look() {
      const memoryBank = await options.openMemoryBank();
      let looked: LookedAt | undefined;
      await inTurn(async () => {
        const kept = parseDeviceRecord(openStorage().getItem(recordKey));
        const { record } = await noted(memoryBank);
        looked = { kept, now: record };
      });
      if (looked === undefined)
        throw new RangeError("the turn ended before the area was looked at");
      return looked;
    },
    receive: ({ entries }, answer) =>
      joined((record, day) => receiveAnswer(record, entries, answer, day)),
    take: (other) =>
      joined((record, day) => {
        const facts = [...other.entries].flatMap(([name, entry]): readonly DeviceFact[] =>
          entry.kind === "choice" && record.entries.has(name) ? [] : [entry],
        );
        return noteFacts(record, facts, day);
      }),
  };
}
