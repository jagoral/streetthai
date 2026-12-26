import type { SavedPhrase } from "@streetthai/db";
import type { Clock } from "../../billing/clock.ts";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import { createSavedVisit, type SavedVisit } from "./saved-visit.ts";

export interface SavedStoreOptions {
  readonly connection: DbConnection;
  readonly clock: Clock;
}

/** The Memory Bank as the screens show it. */
export interface SavedView {
  /** Whether the device's saves are in `phrases`. Until then only what was tapped just now is. */
  readonly isLoaded: boolean;
  /** Whether the device could not read them. The next call of `load` tries again. */
  readonly hasFailed: boolean;
  /** Every saved phrase, the last saved one first. */
  readonly phrases: readonly SavedPhrase[];
}

/**
 * The Memory Bank, shared by every screen. A tap shows at once and is written behind it. When the device
 * refuses, the screens go back to what is stored, and the promise rejects.
 */
export interface SavedStore {
  /** Returns the same object until something changes. */
  read(): SavedView;
  subscribe(listener: () => void): () => void;
  /** Opens the device's storage. Call it as often as needed. */
  load(): Promise<void>;
  save(id: string): Promise<void>;
  /** Puts phrases that were just removed back in their old places. */
  restore(phrases: readonly SavedPhrase[]): Promise<void>;
  remove(phrases: readonly SavedPhrase[]): Promise<void>;
  /** What the open phrase remembers about Save until another one opens. */
  readonly visit: SavedVisit;
}

/** The view before the device's saves are loaded, and on the server. */
export const nothingLoaded: SavedView = { isLoaded: false, hasFailed: false, phrases: [] };

/** Creates the store. It does nothing until the first call, so the server can create it too. */
export function createSavedStore({ connection, clock }: SavedStoreOptions): SavedStore {
  const listeners = new Set<() => void>();
  let edits: readonly Edit[] = [];
  let stored: readonly SavedPhrase[] | undefined;
  let watching: Promise<MemoryBank> | undefined;
  let hasFailed = false;
  let view: SavedView = nothingLoaded;

  function show() {
    const phrases = edits.reduce((list, edit) => edit(list), stored ?? []);
    view = { isLoaded: stored !== undefined, hasFailed, phrases };
    for (const listener of listeners) listener();
  }

  async function watch(): Promise<MemoryBank> {
    const { memoryBank } = (await connection.open({ canWait: true })).db;
    memoryBank.subscribe(() => {
      stored = memoryBank.phrases();
      show();
    });
    return memoryBank;
  }

  function open(): Promise<MemoryBank> {
    watching ??= watch();
    return watching;
  }

  async function load(): Promise<void> {
    try {
      const memoryBank = await open();
      await memoryBank.preload();
      hasFailed = memoryBank.phrases() === undefined;
    } catch {
      hasFailed = true;
    }
    if (hasFailed !== view.hasFailed) show();
  }

  async function write(
    edit: Edit,
    ask: (memoryBank: MemoryBank) => Promise<unknown>,
  ): Promise<void> {
    edits = [...edits, edit];
    show();
    try {
      await connection.open();
      await ask(await open());
      await load();
    } finally {
      edits = edits.filter((other) => other !== edit);
      show();
    }
  }

  return {
    visit: createSavedVisit(),
    read: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load,
    save(id) {
      const now = clock.now();
      const saved = { id, savedAt: now.toISOString() };
      return write(
        (list) => (list.some((phrase) => phrase.id === id) ? list : [saved, ...list]),
        (memoryBank) => memoryBank.save(id, now),
      );
    },
    restore: (phrases) =>
      write(
        (list) => withPhrases(list, phrases),
        (memoryBank) => memoryBank.restore(phrases),
      ),
    remove(phrases) {
      const ids = phrases.map(({ id }) => id);
      return write(
        (list) => list.filter(({ id }) => !ids.includes(id)),
        (memoryBank) => memoryBank.remove(ids),
      );
    },
  };
}

/** Adds the phrases that `list` lacks, each in the place that its time gives it. */
export function withPhrases(
  list: readonly SavedPhrase[],
  phrases: readonly SavedPhrase[],
): readonly SavedPhrase[] {
  const missing = phrases.filter(({ id }) => !list.some((other) => other.id === id));
  if (missing.length === 0) return list;
  return missing.reduce<readonly SavedPhrase[]>((all, phrase) => {
    const at = all.findIndex(({ savedAt }) => savedAt < phrase.savedAt);
    return at < 0 ? [...all, phrase] : all.toSpliced(at, 0, phrase);
  }, list);
}

type Edit = (list: readonly SavedPhrase[]) => readonly SavedPhrase[];

type MemoryBank = Awaited<ReturnType<DbConnection["open"]>>["db"]["memoryBank"];
