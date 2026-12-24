import type { RxCollection } from "rxdb";

/**
 * Reads one live document from the storage itself. RxDB's own queries are cached with their promise, so
 * after one failed read they would fail again until the app reloads.
 */
export async function readDocument<Document>(
  { storageInstance }: RxCollection<Document>,
  id: string,
): Promise<Document | undefined> {
  const [document] = await storageInstance.findDocumentsById([id], false);
  return document;
}

/**
 * Creates or replaces one document. It avoids `incrementalUpsert`, which keeps a failed write for its
 * id until the app reloads.
 */
export async function writeDocument<Document>(
  collection: RxCollection<Document>,
  document: Document,
): Promise<void> {
  const { error } = await collection.bulkUpsert([document]);
  if (error.length > 0) throw new DocumentWriteError(error);
}

/** Runs `task` after every earlier one has ended. */
export type Queue = <Result>(task: () => Promise<Result>) => Promise<Result>;

/** A queue whose tasks start in the order of the calls. One that fails does not stop the next. */
export function createQueue(): Queue {
  let last: Promise<unknown> = Promise.resolve();
  return (task) => {
    const next = last.then(task, task);
    last = next;
    return next;
  };
}

/** Thrown when the storage answers that it did not write a document. */
export class DocumentWriteError extends Error {
  constructor(cause: unknown) {
    super("The device did not save the document.", { cause });
    this.name = "DocumentWriteError";
  }
}
