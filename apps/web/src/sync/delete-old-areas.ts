import type { MemoryBank } from "@streetthai/db";
import { isConfirmed, parseDeviceRecord, type DeviceRecord } from "@streetthai/progress";
import {
  areaKey,
  endedKey,
  keysOf,
  offeredToKey,
  databaseBehind,
  ownerKey,
  removedKey,
  storageBehind,
  type AreaStorage,
} from "../lib/area.ts";
import { keysIn } from "../lib/area-owners.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { whileUnheld, type AreaLocks } from "./area-hold.ts";
import { hasDaysIn } from "./days-of-areas.ts";
import {
  createAreaRecord,
  recordKey,
  type AreaRecord,
  type AreaRecordOptions,
} from "./area-record.ts";

export interface OldAreasOptions extends Pick<AreaRecordOptions, "today" | "newId"> {
  readonly openAll: () => AreaStorage;
  readonly openLocks: () => AreaLocks;
  /** The turns of signing in and signing out. It must reject where there are none. */
  readonly inAreaTurn: InTurn;
  /** The turns that taps on Save take too. It must reject where there are none. */
  readonly inSavedTurn: InTurn;
  readonly openDatabase: (name: string) => Promise<OldDatabase>;
  readonly deleteDatabase: (name: string) => Promise<void>;
  /** Leaves the database there, without anything in it. */
  readonly emptyDatabase: (name: string) => Promise<void>;
}

export interface OldDatabase {
  readonly memoryBank: MemoryBank;
  close(): Promise<void>;
}

/**
 * Deletes the areas that somebody has signed out of, each once their account holds everything in it that travels and
 * no tab is in it. One with a day that somebody told waits for its owner, because nothing else holds that day. One whose owner removed their progress goes without the first of the two. One of nobody goes after
 * somebody took it into their account, unless something was learned in it since. Any other area without an owner, one whose
 * session the server has ended, and the current one always stay. The step is `Delete` of `specs/tla/AccountAreas.tla`. An area that cannot be read or deleted stays for the next start.
 */
export async function deleteOldAreas(options: OldAreasOptions): Promise<void> {
  const { openAll, openLocks, inAreaTurn } = options;
  for (const prefix of oldAreasIn(openAll())) {
    try {
      await whileUnheld(prefix, openLocks, () =>
        inAreaTurn(async () => {
          if (!isOld(openAll(), prefix)) return;
          await options.inSavedTurn(async () => {
            const inThisTurn = { ...options, inSavedTurn: atOnce };
            if (!(await mayGo(inThisTurn, prefix))) return;
            const offeredTo =
              openAll().getItem(prefix + ownerKey) ?? openAll().getItem(prefix + offeredToKey);
            await removeDatabase(options, prefix);
            removeKeys(openAll(), prefix);
            if (prefix === "" && offeredTo !== null) openAll().setItem(offeredToKey, offeredTo);
          });
        }),
      );
    } catch {
      continue;
    }
  }
}

/**
 * The database of the first area is only emptied. A tab with a version from before 27 December 2026 knows no other area
 * and holds no lock on it. What somebody saves in such a tab after a deletion would be lost. In an empty database it
 * stays. Such a tab can also write back from its memory what the owner had learned, so only the owner is asked about
 * what is found there later.
 */
function removeDatabase(options: OldAreasOptions, prefix: string): Promise<void> {
  const remove = prefix === "" ? options.emptyDatabase : options.deleteDatabase;
  return remove(databaseBehind(prefix));
}

function oldAreasIn(all: AreaStorage): readonly string[] {
  return keysOf(all)
    .flatMap((key) => [ownerKey, removedKey].flatMap((end) => prefixOf(key, end) ?? []))
    .filter((prefix, index, prefixes) => prefixes.indexOf(prefix) === index)
    .filter((prefix) => isOld(all, prefix))
    .filter((prefix) => isGivenUp(all, prefix) || isRecordConfirmed(all, prefix));
}

function isOld(all: AreaStorage, prefix: string): boolean {
  if ((all.getItem(areaKey) ?? "") === prefix) return false;
  if (isGivenUp(all, prefix)) return true;
  const isLeft = all.getItem(prefix + ownerKey) !== null && all.getItem(prefix + endedKey) === null;
  return isLeft && !hasDaysIn(all, prefix);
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
  const isRemoved = isGivenUp(all, prefix);
  if (isRemoved && all.getItem(prefix + ownerKey) !== null) return true;
  if (isRemoved && !(await isAllTaken(options, prefix))) return false;
  return isRemoved || isConfirmed((await inArea(options, prefix, (area) => area.look())).now);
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

/**
 * Notes everything in an area of nobody in the record of that area, because something may have been tapped after the
 * last time. The ids stay the same when it is noted again.
 */
export async function noteArea(options: InAreaOptions, prefix: string): Promise<DeviceRecord> {
  await inArea(options, prefix, (area) => area.note());
  const noted = parseDeviceRecord(options.openAll().getItem(prefix + recordKey));
  if (noted === undefined) throw new RangeError("the area has no record after it was noted");
  return noted;
}

type InAreaOptions = Pick<
  OldAreasOptions,
  "openAll" | "inSavedTurn" | "openDatabase" | "today" | "newId"
>;

/** Opens an area that is not the current one. */
export async function inArea<T>(
  { openAll, inSavedTurn, openDatabase, today, newId }: InAreaOptions,
  prefix: string,
  work: (area: AreaRecord) => Promise<T>,
): Promise<T> {
  const { memoryBank, close } = await openDatabase(databaseBehind(prefix));
  try {
    const openStorage = () => storageBehind(openAll(), prefix);
    const openMemoryBank = async () => memoryBank;
    return await work(
      createAreaRecord({ openStorage, openMemoryBank, inTurn: inSavedTurn, today, newId }),
    );
  } finally {
    await close();
  }
}

/** For work inside a turn that has begun. */
const atOnce: InTurn = (work) => work();
