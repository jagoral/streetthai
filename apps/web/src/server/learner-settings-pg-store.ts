import type { LearnerSettingsStore } from "@streetthai/api";
import { and, asc, eq, gt, or, sql } from "drizzle-orm";
import type { Database } from "./db.ts";
import { learnerSettings } from "./db/schema.ts";

type PullResult = Awaited<ReturnType<LearnerSettingsStore["pull"]>>;
type Doc = PullResult["documents"][number];

/**
 * Postgres `LearnerSettingsStore` on Neon. Writes run in one transaction per push with the
 * Learner's rows locked, so `updatedAt` strictly increases per Learner.
 */
export function createPgLearnerSettingsStore({
  db,
  now,
}: {
  db: Database;
  now: () => Date;
}): LearnerSettingsStore {
  const listeners = new Map<string, Set<(batch: PullResult) => void>>();

  return {
    async pull(learnerId, checkpoint, limit) {
      const rows = await db
        .select()
        .from(learnerSettings)
        .where(
          and(
            eq(learnerSettings.learnerId, learnerId),
            checkpoint === null
              ? undefined
              : or(
                  gt(learnerSettings.updatedAt, checkpoint.updatedAt),
                  and(
                    eq(learnerSettings.updatedAt, checkpoint.updatedAt),
                    gt(learnerSettings.id, checkpoint.id),
                  ),
                ),
          ),
        )
        .orderBy(asc(learnerSettings.updatedAt), asc(learnerSettings.id))
        .limit(limit);
      const last = rows.at(-1);
      return {
        documents: rows.map(toDoc),
        checkpoint: last === undefined ? checkpoint : { id: last.id, updatedAt: last.updatedAt },
      };
    },
    async push(learnerId, rows) {
      const { conflicts, written } = await db.transaction(async (tx) => {
        const current = await tx
          .select()
          .from(learnerSettings)
          .where(eq(learnerSettings.learnerId, learnerId))
          .for("update");
        const byId = new Map(current.map((row) => [row.id, row]));
        let lastUpdatedAt = Math.max(0, ...current.map((row) => row.updatedAt));
        const rejected: Doc[] = [];
        const applied: (typeof learnerSettings.$inferSelect)[] = [];
        for (const row of rows) {
          const existing = byId.get(row.newDocumentState.id);
          if (existing !== undefined && !sameDoc(toDoc(existing), row.assumedMasterState)) {
            rejected.push(toDoc(existing));
            continue;
          }
          lastUpdatedAt = Math.max(now().getTime(), lastUpdatedAt + 1);
          const { id, politeParticle, _deleted: deleted } = row.newDocumentState;
          const next = {
            learnerId,
            id,
            politeParticle,
            deleted,
            updatedAt: lastUpdatedAt,
          };
          await tx
            .insert(learnerSettings)
            .values(next)
            .onConflictDoUpdate({
              target: [learnerSettings.learnerId, learnerSettings.id],
              set: {
                politeParticle: sql`excluded.polite_particle`,
                deleted: sql`excluded.deleted`,
                updatedAt: sql`excluded.updated_at`,
              },
            });
          byId.set(next.id, next);
          applied.push(next);
        }
        return { conflicts: rejected, written: applied };
      });
      const last = written.at(-1);
      if (last !== undefined) {
        const batch = {
          documents: written.map(toDoc),
          checkpoint: { id: last.id, updatedAt: last.updatedAt },
        };
        // SHORTCUT: in-process fan-out, one replica only; LISTEN/NOTIFY or a broker before scaling out.
        for (const listener of listeners.get(learnerId) ?? []) listener(batch);
      }
      return conflicts;
    },
    subscribe(learnerId, listener) {
      const set = listeners.get(learnerId) ?? new Set();
      set.add(listener);
      listeners.set(learnerId, set);
      return () => set.delete(listener);
    },
  };
}

function toDoc(row: typeof learnerSettings.$inferSelect): Doc {
  return {
    id: row.id,
    politeParticle: row.politeParticle === "ka" ? "ka" : "krap",
    _deleted: row.deleted,
  };
}

function sameDoc(a: Doc, b: Doc | undefined): boolean {
  if (b === undefined) return false;
  const { _deleted: aDeleted } = a;
  const { _deleted: bDeleted } = b;
  return a.id === b.id && a.politeParticle === b.politeParticle && aDeleted === bDeleted;
}
