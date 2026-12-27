import type { MemoryBank } from "@streetthai/db";
import type { DbConnection } from "../db/use-street-thai-db.ts";
import {
  areaKey,
  databaseBehind,
  keysOf,
  laterAreasKey,
  isLeftOwned,
  leftFound,
  notLooked,
  unsureKey,
  type Area,
  type AreaStorage,
} from "../lib/area.ts";
import type { SharedBrowser } from "../lib/area-owners.ts";
import type { InTurn } from "../lib/in-turn.ts";
import type { OldDatabase } from "./delete-old-areas.ts";

/** So long a sign-in waits for the database. */
export const longestLook = 10_000;

/** So long the look waits for a save that another tab has begun. A tab that is frozen must not hold it back. */
export const longestSave = 1_000;

/**
 * Looks once whether the database holds saved phrases although the storage was new, as after a loss. Call it when the
 * database is open and nothing was written into it yet: whatever is there then is from before the loss. It asks no
 * clock, because a phone can have a wrong one. When another tab was first, its answer stands. It takes the turn of the
 * saves, so that it sees one that had begun before the loss. Answers whether the saved phrases may be used now: not when
 * they could not be read.
 */
export async function lookForLeft(
  area: Area,
  memoryBank: Pick<MemoryBank, "documents">,
  inSavedTurn: InTurn,
  sleep: (ms: number) => Promise<void>,
): Promise<boolean> {
  if (!isOpen(area)) return true;
  let looking: Promise<void> | undefined;
  const look = () => (looking ??= lookNow(area, memoryBank));
  try {
    await Promise.race([inSavedTurn(look), sleep(longestSave).then(look)]);
    return true;
  } catch {
    return false;
  }
}

function isOpen(area: Area): boolean {
  try {
    return area.prefix() === "" && area.openStorage().getItem(unsureKey) === notLooked;
  } catch {
    return false;
  }
}

async function lookNow(area: Area, memoryBank: Pick<MemoryBank, "documents">): Promise<void> {
  const documents = await memoryBank.documents();
  if (!isOpen(area)) return;
  try {
    const storage = area.openStorage();
    if (documents.some(({ isRemoved }) => !isRemoved)) storage.setItem(unsureKey, leftFound);
    else storage.removeItem(unsureKey);
  } catch {
    return;
  }
}

/**
 * Looks once after a loss for the databases of later areas, and marks each one without a key, or nothing would lead to
 * it any more. The question then finds it. Nobody waits for this. A browser that cannot list them is asked again at the
 * next start.
 */
export async function findLaterAreas(
  openAll: () => AreaStorage,
  listDatabases = databasesHere,
): Promise<void> {
  try {
    if (openAll().getItem(laterAreasKey) === null) return;
    const databases = await listDatabases();
    const all = openAll();
    const keys = keysOf(all);
    for (const name of databases) {
      const prefix = `${/^rxdb-dexie-streetthai-(area-.+?)--/.exec(name)?.[1] ?? ""}:`;
      const isKnown = all.getItem(areaKey) === prefix || keys.some((key) => key.startsWith(prefix));
      if (prefix !== ":" && !isKnown) all.setItem(prefix + unsureKey, leftFound);
    }
    all.removeItem(laterAreasKey);
  } catch {
    return;
  }
}

async function databasesHere(): Promise<readonly string[]> {
  return (await indexedDB.databases()).map(({ name }) => name ?? "");
}

/**
 * Looks into the first area from a later one, when nobody could look into it while it was the current one. Its phrases
 * are from before a loss: nothing can have been saved in it since, because a tab without that look saves nothing. When
 * it has an owner then, it loses them. An area that still cannot be read stays as it is, so that its owner finds it.
 */
export async function lookIntoFirst(
  browser: Pick<SharedBrowser, "openAll" | "inTurn" | "newName">,
  openDatabase: (name: string) => Promise<OldDatabase>,
): Promise<void> {
  const { openAll } = browser;
  const isWaiting = () =>
    openAll().getItem(unsureKey) === notLooked && (openAll().getItem(areaKey) ?? "") !== "";
  if (!isWaiting()) return;
  const database = await openDatabase(databaseBehind(""));
  try {
    const documents = await database.memoryBank.documents();
    if (!isWaiting()) return;
    if (documents.some(({ isRemoved }) => !isRemoved)) openAll().setItem(unsureKey, leftFound);
    else openAll().removeItem(unsureKey);
  } finally {
    await database.close();
  }
  if (!mustPart(openAll)) return;
  const { partFromUnsure } = await import("../lib/area-owners.ts");
  await partFromUnsure(browser);
}

/**
 * Keeps the database closed for this tab while somebody owns phrases from before a loss: `partFromUnsure` comes first.
 * When they are signed in, the app then loads anew. So they never see phrases that may be of somebody else. Call it
 * after `lookForLeft`.
 */
export async function partBeforeUse(
  browser: Pick<SharedBrowser, "openAll" | "inTurn" | "newName" | "loadAnew">,
): Promise<void> {
  if (!mustPart(browser.openAll)) return;
  const { partFromUnsure } = await import("../lib/area-owners.ts");
  if (!(await partFromUnsure(browser))) return;
  browser.loadAnew();
  await new Promise<never>(() => {});
}

function mustPart(openAll: () => AreaStorage): boolean {
  try {
    return isLeftOwned(openAll());
  } catch {
    return false;
  }
}

/** Waits until the database of this tab was looked into. One that cannot be read in time leaves the question open. */
export function createLook(
  connection: Pick<DbConnection, "open">,
  sleep: (ms: number) => Promise<void>,
): () => Promise<void> {
  return () => Promise.race([connection.open().then(over, over), sleep(longestLook)]);
}

const over = () => undefined;
