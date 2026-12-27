import type { DbConnection } from "../db/use-street-thai-db.ts";

/** So long a sign-in waits for the database. */
export const longestLook = 10_000;

/**
 * Whether the database of this tab holds a phrase that was saved before `since`, or cannot be read in time. Somebody
 * may then have used this browser before it lost its other storage.
 */
export function createOlderSaves(
  connection: Pick<DbConnection, "open">,
  sleep: (ms: number) => Promise<void>,
): (since: string) => Promise<boolean> {
  async function look(since: string): Promise<boolean> {
    const { db } = await connection.open();
    const documents = await db.memoryBank.documents();
    return documents.some(
      ({ savedAt, isRemoved }) => !isRemoved && Date.parse(savedAt) < Date.parse(since),
    );
  }

  return (since) =>
    Promise.race([look(since).catch(() => true), sleep(longestLook).then(() => true)]);
}
