import { createCollection, type Collection } from "@tanstack/db";
import { rxdbCollectionOptions } from "@tanstack/rxdb-db-collection";
import { prepareQuery, type RxCollection, type RxDatabase, type RxJsonSchema } from "rxdb";
import * as z from "zod/mini";
import { createQueue, DocumentWriteError } from "./documents.ts";

/** Zod schema for one phrase in the Memory Bank. */
export const savedPhraseSchema = z.object({
  /** The id of the Phrase Card when it was saved. That card may have been retired since. */
  id: z.string().check(z.minLength(1)),
  savedAt: z.iso.datetime(),
});

/** One phrase that the Learner saved. */
export type SavedPhrase = z.infer<typeof savedPhraseSchema>;

/** The document of a phrase, which stays when the phrase is removed. */
export interface SavedDocument extends SavedPhrase {
  readonly isRemoved: boolean;
}

/** What the Memory Bank must change to show what another device did. */
export interface MemoryBankChanges {
  readonly save: readonly SavedPhrase[];
  readonly remove: readonly string[];
}

/**
 * The Learner's Memory Bank on this device, one document per phrase. Saves, restores and removals take
 * effect in the order of the calls. Each one is on disk when its promise resolves, and one that the
 * device refused can be tried again. Only a Memory Bank that could not open at all stays closed until
 * the app reloads: it never loads, and each write rejects.
 */
export interface MemoryBank {
  /**
   * Loads the phrases. It never rejects: when the device cannot read them, `phrases` stays `undefined`,
   * and the next call tries again.
   */
  preload(): Promise<void>;
  /**
   * Every saved phrase, the last saved one first, or `undefined` while they are not loaded. Still
   * `undefined` after `await preload()` means that the device could not read them. It returns the same
   * array until something changes.
   */
  phrases(): readonly SavedPhrase[] | undefined;
  /** Calls `listener` once the phrases have loaded and after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
  /** Saves a phrase as the newest one. A phrase that is already saved keeps its place. */
  save(id: string, now: Date): Promise<SavedPhrase>;
  /** Puts phrases that were just removed back in their old places. One saved again since stays put. */
  restore(phrases: readonly SavedPhrase[]): Promise<void>;
  /**
   * Removes the phrases saved under exactly these ids in one write, so a device that refuses it keeps
   * them all. Each leaves a deleted document, which later tells the server about the removal. An id that
   * is not saved is skipped. One that another tab changes at that moment is removed by a second write.
   */
  remove(ids: readonly string[]): Promise<void>;
  /**
   * Every document as it is on the disk, those of removed phrases too. Unlike `phrases`, it needs no `preload`, and
   * it rejects when the device cannot read.
   */
  documents(): Promise<readonly SavedDocument[]>;
  /**
   * Shows what another device did: saves each phrase with exactly this time, also in place of another time, and
   * removes the phrases with these ids. A device that refuses one of both writes rejects, and may have made the other.
   */
  change(changes: MemoryBankChanges): Promise<void>;
  /** Waits for the writes that were asked for, and closes. */
  close(): Promise<void>;
}

/**
 * Opens the Memory Bank in an open database. A device that cannot make room for it still opens
 * everything else.
 */
export async function openMemoryBank(database: RxDatabase, name: string): Promise<MemoryBank> {
  try {
    const { memory_bank } = await database.addCollections<MemoryBankCollections>({
      memory_bank: { schema: memoryBankRxSchema },
    });
    return createMemoryBank(memory_bank, name);
  } catch (error) {
    return closedMemoryBank(error);
  }
}

interface MemoryBankCollections {
  memory_bank: RxCollection<SavedPhrase>;
}

const memoryBankRxSchema: RxJsonSchema<SavedPhrase> = {
  version: 0,
  primaryKey: "id",
  type: "object",
  properties: {
    id: {
      type: "string",
      maxLength: 128,
    },
    savedAt: {
      type: "string",
    },
  },
  required: ["id", "savedAt"],
  additionalProperties: false,
};

function createMemoryBank(stored: RxCollection<SavedPhrase>, name: string): MemoryBank {
  const shown: Collection<SavedPhrase, string> = createCollection(
    rxdbCollectionOptions({
      id: `${name}:memory_bank`,
      rxCollection: stored,
      schema: savedPhraseSchema,
    }),
  );
  const { storageInstance } = stored;
  const inOrder = createQueue();
  const listeners = new Set<() => void>();
  let phrases: readonly SavedPhrase[] | undefined;
  let loading: Promise<void> | undefined;

  function refresh() {
    if (!shown.isReady()) return;
    phrases = shown.toArray.map(({ id, savedAt }) => ({ id, savedAt })).toSorted(newestFirst);
    for (const listener of listeners) listener();
  }

  async function load() {
    const changes = shown.subscribeChanges(refresh);
    try {
      await shown.preload();
      refresh();
    } catch {
      changes.unsubscribe();
      await shown.cleanup();
      loading = undefined;
    }
  }

  /** Counts removed phrases too, because an undo can bring them back. */
  async function readNewest(): Promise<SavedPhrase | undefined> {
    const query = prepareQuery<SavedPhrase>(storageInstance.schema, {
      selector: {},
      sort: [{ savedAt: "desc" }, { id: "asc" }],
      skip: 0,
      limit: 1,
    });
    const { documents } = await storageInstance.query(query);
    return documents[0];
  }

  async function removeAll(ids: readonly string[]): Promise<void> {
    const live = await storageInstance.findDocumentsById([...ids], false);
    if (live.length === 0) return;
    const { error } = await storageInstance.bulkWrite(
      live.map((previous) => ({ previous, document: { ...previous, _deleted: true } })),
      "memory-bank-remove",
    );
    const changedMeanwhile = error.filter(({ status }) => status === conflict);
    if (changedMeanwhile.length < error.length) throw new DocumentWriteError(error);
    await removeAll(changedMeanwhile.map(({ documentId }) => documentId));
  }

  return {
    preload: () => (loading ??= load()),
    phrases: () => phrases,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    save: (id, now) =>
      inOrder(async () => {
        const savedAt = savedAfter(await readNewest(), now);
        const saved = await stored.insertIfNotExists({ id, savedAt });
        return { id: saved.id, savedAt: saved.savedAt };
      }),
    restore: (removed) =>
      inOrder(async () => {
        const documents = new Map(removed.map(({ id, savedAt }) => [id, { id, savedAt }]));
        const { error } = await stored.bulkInsert([...documents.values()]);
        if (error.some(({ status }) => status !== conflict)) throw new DocumentWriteError(error);
      }),
    remove: (ids) => inOrder(() => removeAll(ids)),
    documents: () =>
      inOrder(async () => {
        const query = prepareQuery<SavedPhrase>(storageInstance.schema, {
          selector: {},
          sort: [{ id: "asc" }],
          skip: 0,
        });
        const { documents } = await storageInstance.query(query);
        return documents.map(({ id, savedAt, _deleted }) => ({ id, savedAt, isRemoved: _deleted }));
      }),
    change: ({ save, remove }) =>
      inOrder(async () => {
        const { error } = await stored.bulkUpsert(save.map(({ id, savedAt }) => ({ id, savedAt })));
        if (error.length > 0) throw new DocumentWriteError(error);
        await removeAll(remove);
      }),
    async close() {
      await inOrder(() => shown.cleanup());
      await stored.close().catch(() => undefined);
    },
  };
}

/** The status of a write that lost to another one, as from a second tab. */
const conflict = 409;

/** A Memory Bank that shows nothing and refuses each write. Everything else in the database stays open. */
export function closedMemoryBank(reason: unknown): MemoryBank {
  const refuse = () => Promise.reject(new MemoryBankClosedError(reason));
  return {
    preload: () => Promise.resolve(),
    phrases: () => undefined,
    subscribe: () => () => {},
    save: refuse,
    restore: refuse,
    remove: refuse,
    documents: refuse,
    change: refuse,
    close: () => Promise.resolve(),
  };
}

function newestFirst(a: SavedPhrase, b: SavedPhrase): number {
  if (a.savedAt !== b.savedAt) return a.savedAt > b.savedAt ? -1 : 1;
  return a.id < b.id ? -1 : 1;
}

/**
 * When a phrase saved at `now` counts as saved: later than every other one, removed ones included, and
 * also after the device's clock went back, so the last saved phrase always stands first.
 */
function savedAfter(newest: SavedPhrase | undefined, now: Date): string {
  const earliest = newest === undefined ? 0 : Date.parse(newest.savedAt) + 1;
  return new Date(Math.max(now.getTime(), earliest)).toISOString();
}

class MemoryBankClosedError extends Error {
  constructor(cause: unknown) {
    super(`The Memory Bank could not open on this device: ${String(cause)}`, { cause });
    this.name = "MemoryBankClosedError";
  }
}
