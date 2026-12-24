import { createCollection, type Collection } from "@tanstack/db";
import { rxdbCollectionOptions } from "@tanstack/rxdb-db-collection";
import type { RxCollection, RxDatabase, RxJsonSchema } from "rxdb";
import { z } from "zod";

/** Zod schema for one phrase in the Memory Bank. */
export const savedPhraseSchema = z.object({
  /** The id of the Phrase Card when it was saved. That card may have been retired since. */
  id: z.string().min(1),
  savedAt: z.iso.datetime(),
});

/** One phrase that the Learner saved. */
export type SavedPhrase = z.infer<typeof savedPhraseSchema>;

/**
 * The Learner's Memory Bank on this device, one document per phrase. Saves, restores and removals take
 * effect in the order of the calls, and each one is on disk when its promise resolves.
 */
export interface MemoryBank {
  /** Loads the phrases. It never rejects: when the device cannot, `phrases` stays `undefined`. */
  preload(): Promise<void>;
  /** Every saved phrase, the last saved one first, or `undefined` while they are not loaded. */
  phrases(): readonly SavedPhrase[] | undefined;
  /** Calls `listener` after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
  /** Saves a phrase as the newest one. A phrase that is already saved keeps its place. */
  save(id: string, now: Date): Promise<SavedPhrase>;
  /** Puts phrases that were just removed back in their old places. */
  restore(phrases: readonly SavedPhrase[]): Promise<void>;
  /** Removes phrases. Each leaves a deleted document, which later tells the server about it. */
  remove(ids: readonly string[]): Promise<void>;
  close(): Promise<void>;
}

/**
 * Opens the Memory Bank in an open database. A device that cannot make room for it still opens
 * everything else: the Memory Bank then never loads, and each save rejects.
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
  const inOrder = createQueue();

  return {
    preload: () => shown.preload().catch(() => undefined),
    phrases: () => (shown.isReady() ? shown.toArray.toSorted(newestFirst) : undefined),
    subscribe(listener) {
      const subscription = shown.subscribeChanges(listener);
      return () => subscription.unsubscribe();
    },
    save: (id, now) =>
      inOrder(async () => {
        const [newest] = await stored.find({ sort: [{ savedAt: "desc" }], limit: 1 }).exec();
        const saved = await stored.insertIfNotExists({ id, savedAt: savedAfter(newest, now) });
        return { id: saved.id, savedAt: saved.savedAt };
      }),
    restore: (phrases) =>
      inOrder(async () => {
        for (const { id, savedAt } of phrases) await stored.incrementalUpsert({ id, savedAt });
      }),
    remove: (ids) =>
      inOrder(async () => {
        for (const id of ids) {
          const phrase = await stored.findOne(id).exec();
          await phrase?.incrementalRemove();
        }
      }),
    close: () => shown.cleanup(),
  };
}

function closedMemoryBank(reason: unknown): MemoryBank {
  const refuse = () => Promise.reject(new MemoryBankClosedError(reason));
  return {
    preload: () => Promise.resolve(),
    phrases: () => undefined,
    subscribe: () => () => {},
    save: refuse,
    restore: refuse,
    remove: refuse,
    close: () => Promise.resolve(),
  };
}

function newestFirst(a: SavedPhrase, b: SavedPhrase): number {
  if (a.savedAt !== b.savedAt) return a.savedAt > b.savedAt ? -1 : 1;
  return a.id < b.id ? -1 : 1;
}

/**
 * When a phrase saved at `now` counts as saved: later than every other one, also after the device's
 * clock went back, so the last saved phrase always stands first.
 */
function savedAfter(newest: SavedPhrase | undefined, now: Date): string {
  const earliest = newest === undefined ? 0 : Date.parse(newest.savedAt) + 1;
  return new Date(Math.max(now.getTime(), earliest)).toISOString();
}

type Queue = <Result>(write: () => Promise<Result>) => Promise<Result>;

/** Starts each write after the one before it has ended, also when that one failed. */
function createQueue(): Queue {
  let last: Promise<unknown> = Promise.resolve();
  return (write) => {
    const next = last.then(write, write);
    last = next;
    return next;
  };
}

class MemoryBankClosedError extends Error {
  constructor(cause: unknown) {
    super("The Memory Bank could not open on this device.", { cause });
    this.name = "MemoryBankClosedError";
  }
}
