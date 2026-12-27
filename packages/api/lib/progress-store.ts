import {
  emptyAccount,
  exchangeProgress,
  parseHeldProgress,
  type AccountProgress,
  type ProgressAnswer,
  type ReadRequest,
} from "@streetthai/progress";
import { eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { user } from "../auth-schema.ts";
import { learnerProgress } from "../progress-schema.ts";

/**
 * Where the progress of the accounts is kept: `drizzleProgressStore(db)` in production,
 * `memoryProgressStore()` in tests.
 */
export interface ProgressStore {
  /**
   * Joins a request with what the account holds. When it answers, everything in the answer is stored. It
   * answers `undefined`, and writes nothing, when the account is gone.
   */
  exchange(learnerId: string, request: ReadRequest, now: Date): Promise<ProgressAnswer | undefined>;
}

/** Options for `memoryProgressStore`. */
export interface MemoryProgressStoreOptions {
  learnerExists: (learnerId: string) => boolean;
}

/**
 * Keeps progress in Postgres. Two devices of one account wait for each other, and an account that is being
 * deleted takes its progress along: the row of the user is held until the progress is written.
 */
export function drizzleProgressStore(db: PgDatabase<PgQueryResultHKT>): ProgressStore {
  return {
    exchange: (learnerId, request, now) =>
      db.transaction(async (tx) => {
        const learners = await tx
          .select({ id: user.id })
          .from(user)
          .where(eq(user.id, learnerId))
          .for("key share");
        if (learners.length === 0) return undefined;

        await tx
          .insert(learnerProgress)
          .values({ learnerId, version: emptyAccount.version, entries: "[]", updatedAt: now })
          .onConflictDoNothing();
        const [row] = await tx
          .select()
          .from(learnerProgress)
          .where(eq(learnerProgress.learnerId, learnerId))
          .for("update");
        const held =
          row === undefined
            ? emptyAccount
            : { version: row.version, ...parseHeldProgress(row.entries) };

        const { account, answer } = exchangeProgress(held, request, dayOf(now));
        if (account !== held) {
          await tx
            .update(learnerProgress)
            .set({ version: account.version, entries: toText(account), updatedAt: now })
            .where(eq(learnerProgress.learnerId, learnerId));
        }
        return answer;
      }),
  };
}

/** Keeps progress in memory, by the same rules. */
export function memoryProgressStore({ learnerExists }: MemoryProgressStoreOptions): ProgressStore {
  const accounts = new Map<string, AccountProgress>();
  return {
    async exchange(learnerId, request, now) {
      if (!learnerExists(learnerId)) return undefined;
      const { account, answer } = exchangeProgress(
        accounts.get(learnerId) ?? emptyAccount,
        request,
        dayOf(now),
      );
      accounts.set(learnerId, account);
      return answer;
    },
  };
}

function toText({ entries, others }: AccountProgress): string {
  return JSON.stringify([...entries.values(), ...others.values()]);
}

function dayOf(now: Date): string {
  return now.toISOString().slice(0, 10);
}
