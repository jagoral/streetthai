import type { DeviceRecord } from "@streetthai/progress";
import type { SharedBrowser } from "../lib/area-owners.ts";
import { databaseBehind, ownerKey, removedKey, storageBehind } from "../lib/area.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { createAreaRecord, type AreaRecordOptions } from "./area-record.ts";
import type { OldDatabase } from "./delete-old-areas.ts";

export interface NewAreaOptions
  extends Pick<SharedBrowser, "openAll" | "newName">, Pick<AreaRecordOptions, "today" | "newId"> {
  readonly inSavedTurn: InTurn;
  readonly openDatabase: (name: string) => Promise<OldDatabase>;
}

/** Makes an area that counts as removed until both marks are right. So a stop leaves nothing that is half full. */
export function beginArea(
  { openAll, newName }: Pick<NewAreaOptions, "openAll" | "newName">,
  learnerId: string,
): string {
  const prefix = `area-${newName()}:`;
  openAll().setItem(prefix + removedKey, "1");
  openAll().setItem(prefix + ownerKey, learnerId);
  return prefix;
}

export async function fillArea(
  { openAll, openDatabase, inSavedTurn, today, newId }: NewAreaOptions,
  prefix: string,
  entries: DeviceRecord["entries"],
): Promise<void> {
  const { memoryBank, close } = await openDatabase(databaseBehind(prefix));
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
