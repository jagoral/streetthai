import type { MemoryBank } from "@streetthai/db";
import { isConfirmed, parseDeviceRecord, type DeviceRecord } from "@streetthai/progress";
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
 * no tab is in it. One whose owner removed their progress goes without the first of the two. One of nobody goes after
 * somebody took it into their account, unless something was learned in it since. Any other area without an owner and
 * the current one always stay. The step is `Delete` of `specs/tla/AccountAreas.tla`. An area that cannot be read or
 * deleted stays for the next start.
 */
export async function deleteOldAreas(options: OldAreasOptions): Promise<void> {
  const { openAll, openLocks, inAreaTurn } = options;
  for (const prefix of oldAreasIn(openAll())) {
    try {
      await whileUnheld(prefix, openLocks, () =>
        inAreaTurn(async () => {
          if (!isOld(openAll(), prefix)) return;
          if (!(await mayGo(options, prefix))) return;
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
    .flatMap((key) => [ownerKey, removedKey].flatMap((end) => prefixOf(key, end) ?? []))
    .filter((prefix, index, prefixes) => prefixes.indexOf(prefix) === index)
    .filter((prefix) => isOld(all, prefix))
    .filter((prefix) => isGivenUp(all, prefix) || isRecordConfirmed(all, prefix));
}

function isOld(all: AreaStorage, prefix: string): boolean {
  const isLeft = all.getItem(prefix + ownerKey) !== null || isGivenUp(all, prefix);
  return (all.getItem(areaKey) ?? "") !== prefix && isLeft;
}

function isGivenUp(all: AreaStorage, prefix: string): boolean {
  return all.getItem(prefix + removedKey) !== null;
}

function isRecordConfirmed(all: AreaStorage, prefix: string): boolean {
  const record = parseDeviceRecord(all.getItem(prefix + recordKey));
  return record !== undefined && isConfirmed(record);
}

async function mayGo(options: OldAreasOptions, prefix: string): Promise<boolean> {
  const all = options.openAll();
  if (!isGivenUp(all, prefix)) return isConfirmed(await noteArea(options, prefix));
  return all.getItem(prefix + ownerKey) !== null || (await isAllTaken(options, prefix));
}

/**
 * Whether nothing was learned in an area after somebody took it into their account, as in a tab that did not notice.
 * Otherwise the area is one of nobody again, and the app asks about it once more. The mark is away while this looks,
 * so that a stop in between leads to the question and not to a loss.
 */
async function isAllTaken(options: OldAreasOptions, prefix: string): Promise<boolean> {
  const all = options.openAll();
  const taken = parseDeviceRecord(all.getItem(prefix + recordKey))?.entries;
  all.removeItem(prefix + removedKey);
  const { entries } = await noteArea(options, prefix);
  for (const [name, entry] of entries) {
    if (entry.kind === "save" && entry.isRemoved) continue;
    if (JSON.stringify(entry) !== JSON.stringify(taken?.get(name))) return false;
  }
  all.setItem(prefix + removedKey, "1");
  return true;
}

/**
 * The record, the mark of a removal and the owner go last. When the app stops in between, the area still counts as one
 * that may go, and the next start deletes the rest.
 */
function removeKeys(all: AreaStorage, prefix: string): void {
  const keys = keysIn(all, prefix);
  const last = [prefix + recordKey, prefix + removedKey, prefix + ownerKey];
  for (const key of keys) if (!last.includes(key)) all.removeItem(key);
  for (const key of last) all.removeItem(key);
}

/** What stands in front of a key with this name, when it has this name. */
function prefixOf(key: string, name: string): string | undefined {
  return key.endsWith(name) ? key.slice(0, -name.length) : undefined;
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

/** The keys of the area with this prefix, without those of the device. */
export function keysIn(all: AreaStorage, prefix: string): readonly string[] {
  return keysOf(all).filter((key) => (prefix === "" ? isOfFirstArea(key) : key.startsWith(prefix)));
}

export function keysOf(all: AreaStorage): readonly string[] {
  return Array.from({ length: all.length }, (_, index) => all.key(index) ?? "");
}

/**
 * Notes everything in an area that is not the current one in the record of that area, because something may have been
 * tapped after the last time. The ids stay the same when it is noted again.
 */
export async function noteArea(
  options: Pick<OldAreasOptions, "openAll" | "inSavedTurn" | "openDatabase" | "today" | "newId">,
  prefix: string,
): Promise<DeviceRecord> {
  const { openAll, inSavedTurn, today, newId } = options;
  const openStorage = () => storageBehind(openAll(), prefix);
  const database = await options.openDatabase(databaseBehind(prefix));
  try {
    const area = createAreaRecord({
      openStorage,
      openMemoryBank: async () => database.memoryBank,
      inTurn: inSavedTurn,
      today,
      newId,
    });
    await area.note();
  } finally {
    await database.close();
  }
  const noted = parseDeviceRecord(openStorage().getItem(recordKey));
  if (noted === undefined) throw new RangeError("the area has no record after it was noted");
  return noted;
}
