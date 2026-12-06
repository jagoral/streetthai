import * as z from "zod";
import { politeParticles } from "./learner.ts";

/**
 * A Learner-settings document as RxDB replicates it: the client document plus `_deleted`.
 */
export const learnerSettingsDocSchema = z.object({
  id: z.string().min(1).max(64),
  politeParticle: z.enum(politeParticles),
  _deleted: z.boolean(),
});

export type LearnerSettingsDoc = z.infer<typeof learnerSettingsDocSchema>;

/**
 * Position in a Learner's change feed: the last pulled document's server `updatedAt` and `id`.
 */
export const syncCheckpointSchema = z.object({
  id: z.string(),
  updatedAt: z.number().int().nonnegative(),
});

export type SyncCheckpoint = z.infer<typeof syncCheckpointSchema>;

/**
 * One client write: the state the client last saw from the server, and its new state.
 */
export const pushRowSchema = z.object({
  assumedMasterState: learnerSettingsDocSchema.optional(),
  newDocumentState: learnerSettingsDocSchema,
});

export type PushRow = z.infer<typeof pushRowSchema>;

/**
 * Body of a pull response and of each `change` event on the stream.
 */
export const pullResultSchema = z.object({
  documents: z.array(learnerSettingsDocSchema),
  checkpoint: syncCheckpointSchema.nullable(),
});

export type PullResult = z.infer<typeof pullResultSchema>;

/**
 * Server-side Learner settings, scoped per Learner. Every write gets a strictly increasing
 * `updatedAt`, so a `(updatedAt, id)` checkpoint never skips a change.
 */
export interface LearnerSettingsStore {
  /** Documents changed after `checkpoint` (all when `null`), oldest first, at most `limit`. */
  pull(learnerId: string, checkpoint: SyncCheckpoint | null, limit: number): Promise<PullResult>;
  /** Applies non-conflicting rows; returns the current server document for each conflict. */
  push(learnerId: string, rows: readonly PushRow[]): Promise<LearnerSettingsDoc[]>;
  /** Calls `listener` with every batch written for the Learner; returns an unsubscribe. */
  subscribe(learnerId: string, listener: (batch: PullResult) => void): () => void;
}

export type MemoryLearnerSettingsStoreOptions = {
  now: () => Date;
};

/**
 * In-memory `LearnerSettingsStore` for tests and local harnesses.
 */
export function createMemoryLearnerSettingsStore({
  now,
}: MemoryLearnerSettingsStoreOptions): LearnerSettingsStore {
  const rowsByLearner = new Map<string, Map<string, StoredRow>>();
  const listenersByLearner = new Map<string, Set<(batch: PullResult) => void>>();
  let lastUpdatedAt = 0;

  const rowsOf = (learnerId: string): Map<string, StoredRow> => {
    const existing = rowsByLearner.get(learnerId);
    if (existing !== undefined) return existing;
    const created = new Map<string, StoredRow>();
    rowsByLearner.set(learnerId, created);
    return created;
  };

  return {
    async pull(learnerId, checkpoint, limit) {
      const changed = [...rowsOf(learnerId).values()]
        .filter((row) => checkpoint === null || isAfter(row, checkpoint))
        .toSorted(compareRows)
        .slice(0, limit);
      return toPullResult(changed, checkpoint);
    },
    async push(learnerId, rows) {
      const stored = rowsOf(learnerId);
      const conflicts: LearnerSettingsDoc[] = [];
      const written: StoredRow[] = [];
      for (const row of rows) {
        const current = stored.get(row.newDocumentState.id);
        if (current !== undefined && !sameDoc(current.doc, row.assumedMasterState)) {
          conflicts.push(current.doc);
          continue;
        }
        lastUpdatedAt = Math.max(now().getTime(), lastUpdatedAt + 1);
        const next = { doc: row.newDocumentState, updatedAt: lastUpdatedAt };
        stored.set(next.doc.id, next);
        written.push(next);
      }
      if (written.length > 0) {
        const batch = toPullResult(written, null);
        for (const listener of listenersByLearner.get(learnerId) ?? []) listener(batch);
      }
      return conflicts;
    },
    subscribe(learnerId, listener) {
      const listeners = listenersByLearner.get(learnerId) ?? new Set();
      listeners.add(listener);
      listenersByLearner.set(learnerId, listeners);
      return () => listeners.delete(listener);
    },
  };
}

type StoredRow = { doc: LearnerSettingsDoc; updatedAt: number };

function isAfter(row: StoredRow, checkpoint: SyncCheckpoint): boolean {
  return (
    row.updatedAt > checkpoint.updatedAt ||
    (row.updatedAt === checkpoint.updatedAt && row.doc.id > checkpoint.id)
  );
}

function compareRows(a: StoredRow, b: StoredRow): number {
  return a.updatedAt - b.updatedAt || a.doc.id.localeCompare(b.doc.id);
}

function toPullResult(rows: readonly StoredRow[], fallback: SyncCheckpoint | null): PullResult {
  const last = rows.at(-1);
  return {
    documents: rows.map((row) => row.doc),
    checkpoint: last === undefined ? fallback : { id: last.doc.id, updatedAt: last.updatedAt },
  };
}

function sameDoc(a: LearnerSettingsDoc, b: LearnerSettingsDoc | undefined): boolean {
  if (b === undefined) return false;
  const { _deleted: aDeleted } = a;
  const { _deleted: bDeleted } = b;
  return a.id === b.id && a.politeParticle === b.politeParticle && aDeleted === bDeleted;
}
