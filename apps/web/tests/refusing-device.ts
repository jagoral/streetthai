import type { SavedPhrase } from "@streetthai/db";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { day0 } from "./billing-harness.ts";

export interface FullDisk {
  isFull: boolean;
}

/** A device whose database writes no saves while its disk is full. */
export function refusing(own: DbConnection, disk: FullDisk): DbConnection {
  const open = async () => {
    const { db, politeParticles } = await own.open();
    const { memoryBank } = db;
    return {
      politeParticles,
      db: {
        ...db,
        memoryBank: {
          ...memoryBank,
          save: (id: string) => unlessFull(disk, () => memoryBank.save(id, day0)),
          restore: (phrases: readonly SavedPhrase[]) =>
            unlessFull(disk, () => memoryBank.restore(phrases)),
          remove: (ids: readonly string[]) => unlessFull(disk, () => memoryBank.remove(ids)),
        },
      },
    };
  };
  return { open, learner: own.learner };
}

function unlessFull<Result>(disk: FullDisk, write: () => Promise<Result>): Promise<Result> {
  return disk.isFull ? Promise.reject(new Error("the disk is full")) : write();
}
