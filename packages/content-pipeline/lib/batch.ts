import type { ItemKind } from "./parse/generated.ts";
import type { Generation, WriteItem } from "./adapters.ts";

export interface WriteRequest {
  readonly prompt: string;
  readonly problems: readonly string[];
}

/** Writes several items of one kind in one model call and returns one generation per request. */
export type WriteBatch = (
  kind: ItemKind,
  requests: readonly WriteRequest[],
) => Promise<readonly Generation[]>;

/**
 * Turns a batch writer into an item writer. Items of one kind asked for in the same turn share a
 * call of at most `size` items, so the long writing rules are sent once per batch.
 */
export function batched(size: number, write: WriteBatch): WriteItem {
  const queues = new Map<ItemKind, Waiting[]>();

  function flush(kind: ItemKind): void {
    const queue = queues.get(kind) ?? [];
    queues.delete(kind);
    for (let start = 0; start < queue.length; start += size) {
      void send(kind, queue.slice(start, start + size));
    }
  }

  async function send(kind: ItemKind, batch: readonly Waiting[]): Promise<void> {
    try {
      const generations = await write(
        kind,
        batch.map(({ request }) => request),
      );
      batch.forEach(({ resolve }, index) => resolve(generations[index] ?? skipped));
    } catch (error) {
      for (const { reject } of batch) reject(error);
    }
  }

  return (kind, prompt, problems) =>
    new Promise((resolve, reject) => {
      const queue = queues.get(kind) ?? [];
      if (queue.length === 0) {
        queues.set(kind, queue);
        queueMicrotask(() => flush(kind));
      }
      queue.push({ request: { prompt, problems }, resolve, reject });
    });
}

interface Waiting {
  readonly request: WriteRequest;
  readonly resolve: (generation: Generation) => void;
  readonly reject: Parameters<ConstructorParameters<typeof Promise>[0]>[1];
}

const skipped: Generation = { text: "", inputTokens: 0, outputTokens: 0 };
