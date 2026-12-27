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
  type DeviceRecord,
  type ProgressRequest,
} from "@streetthai/progress";
import type { SettingStorage } from "../audio/click-sounds-setting.ts";
import { createSavedNotes, type NoteStorage } from "../features/saved/saved-notes.ts";
import { settle } from "../features/saved/saved-store.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { isOwnCountry, readFacts, writeStores } from "./area-stores.ts";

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
  /** Joins the answer to a request of `note`, and shows it in the area. Answers the record as it is now. */
  receive(sent: ProgressRequest, answer: DeviceAnswer): Promise<DeviceRecord>;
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
    const documents = await memoryBank.documents();
    const bank = documents.filter(({ id }) => !isOwnCountry(id));
    const storage = openStorage();
    const day = today();
    const kept = parseDeviceRecord(storage.getItem(recordKey)) ?? newDeviceRecord(newId());
    const withSaves = noteSaves(kept, bank, newId, day);
    return { bank, storage, day, record: noteFacts(withSaves, readFacts(storage, kept, day), day) };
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
    async receive({ entries }, answer) {
      const memoryBank = await options.openMemoryBank();
      let shown: DeviceRecord | undefined;
      await inTurn(async () => {
        const { bank, storage, day, record } = await noted(memoryBank);
        const next = receiveAnswer(record, entries, answer, day);
        writeStores(storage, next, day);
        keep(next);
        await memoryBank.change(savesToShow(next, bank));
        shown = markSavesShown(next);
        keep(shown);
      });
      if (shown === undefined) throw new RangeError("the turn ended before the answer was joined");
      return shown;
    },
  };
}
