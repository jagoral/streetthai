import type { MemoryBank } from "@streetthai/db";
import { isConfirmed, parseDeviceRecord } from "@streetthai/progress";
import {
  areaKey,
  databaseBehind,
  ownerKey,
  removedKey,
  storageBehind,
  type AreaStorage,
} from "../lib/area.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { whileUnheld, type AreaLocks } from "./area-hold.ts";
import { createAreaRecord, recordKey, type AreaRecordOptions } from "./area-record.ts";

export interface OldAreasOptions extends Pick<AreaRecordOptions, "today" | "newId"> {
  readonly openAll: () => AreaStorage;
  readonly openLocks: () => AreaLocks;
  /** The turns of signing in and signing out. It must reject where there are none. */
  readonly inAreaTurn: InTurn;
  /** The turns that taps on Save take too. It must reject where there are none. */
  readonly inSavedTurn: InTurn;
  readonly openDatabase: (name: string) => Promise<OldDatabase>;
  readonly deleteDatabase: (name: string) => Promise<void>;
}

export interface OldDatabase {
  readonly memoryBank: MemoryBank;
  close(): Promise<void>;
}

/**
 * Deletes the areas that somebody has signed out of, each once their account holds everything in it that travels and
 * no tab is in it. One whose progress was removed with a confirmed tap goes without the first of the two. An area without an owner and the current one always stay. The step is `Delete` of
 * `specs/tla/AccountAreas.tla`. An area that cannot be read or deleted stays for the next start.
 */
export async function deleteOldAreas(options: OldAreasOptions): Promise<void> {
  const { openAll, openLocks, inAreaTurn } = options;
  for (const prefix of oldAreasIn(openAll())) {
    try {
      await whileUnheld(prefix, openLocks, () =>
        inAreaTurn(async () => {
          if (!isOld(openAll(), prefix)) return;
          if (!isGivenUp(openAll(), prefix) && !(await isAllSent(options, prefix))) return;
          await options.deleteDatabase(databaseBehind(prefix));
          removeKeys(openAll(), prefix);
        }),
      );
    } catch {
      continue;
    }
  }
}

function oldAreasIn(all: AreaStorage): readonly string[] {
  return keysOf(all)
    .filter((key) => key.endsWith(ownerKey))
    .map((key) => key.slice(0, -ownerKey.length))
    .filter((prefix) => isOld(all, prefix))
    .filter((prefix) => isGivenUp(all, prefix) || isRecordConfirmed(all, prefix));
}

function isOld(all: AreaStorage, prefix: string): boolean {
  return (all.getItem(areaKey) ?? "") !== prefix && all.getItem(prefix + ownerKey) !== null;
}

function isGivenUp(all: AreaStorage, prefix: string): boolean {
  return all.getItem(prefix + removedKey) !== null;
}

function isRecordConfirmed(all: AreaStorage, prefix: string): boolean {
  const record = parseDeviceRecord(all.getItem(prefix + recordKey));
  return record !== undefined && isConfirmed(record);
}

/** Notes the area once more, because something may have been tapped after its last exchange. */
async function isAllSent(options: OldAreasOptions, prefix: string): Promise<boolean> {
  const { openAll, inSavedTurn, today, newId } = options;
  const database = await options.openDatabase(databaseBehind(prefix));
  try {
    const area = createAreaRecord({
      openStorage: () => storageBehind(openAll(), prefix),
      openMemoryBank: async () => database.memoryBank,
      inTurn: inSavedTurn,
      today,
      newId,
    });
    await area.note();
  } finally {
    await database.close();
  }
  return isRecordConfirmed(openAll(), prefix);
}

/**
 * The record, the mark of a removal and the owner go last. When the app stops in between, the area still counts as one
 * that may go, and the next start deletes the rest.
 */
function removeKeys(all: AreaStorage, prefix: string): void {
  const keys = keysOf(all).filter((key) =>
    prefix === "" ? isOfFirstArea(key) : key.startsWith(prefix),
  );
  const last = [prefix + recordKey, prefix + removedKey, prefix + ownerKey];
  for (const key of keys) if (!last.includes(key)) all.removeItem(key);
  for (const key of last) all.removeItem(key);
}

/** The keys of the first area have nothing in front, like those that belong to the device. */
function isOfFirstArea(key: string): boolean {
  return key.startsWith("streetthai.") && !ofTheDevice.has(key);
}

/** What stays on the device, whoever uses it: the pointer, and the settings that the router opens for the device. */
const ofTheDevice: ReadonlySet<string> = new Set([
  areaKey,
  "streetthai.click-sounds.v1",
  "streetthai.english-first.v1",
  "streetthai.numbers-first.v1",
  "streetthai.word-by-word.v1",
]);

function keysOf(all: AreaStorage): readonly string[] {
  return Array.from({ length: all.length }, (_, index) => all.key(index) ?? "");
}
