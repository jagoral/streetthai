import type { RxCollection, RxReplicationPullStreamItem } from "rxdb";
import { replicateRxCollection, type RxReplicationState } from "rxdb/plugins/replication";
import { Subject } from "rxjs";
import * as z from "zod";
import {
  learnerSettingsDocSchema,
  pullResultSchema,
  type LearnerSettingsDoc,
  type SyncCheckpoint,
} from "../../sync-contract.ts";

export type ClientLearnerSettings = Omit<LearnerSettingsDoc, "_deleted">;

export type ReplicateLearnerSettingsOptions = {
  collection: RxCollection<ClientLearnerSettings>;
  accessToken: string;
  fetch: typeof globalThis.fetch;
  retryTime: number;
  wait: (ms: number) => Promise<void>;
};

/**
 * Replicates the Learner-settings collection through the Elysia sync routes: checkpointed
 * pull, conflict-detecting push, and a fetch-based SSE stream that asks RxDB to RESYNC on
 * every (re)connect.
 */
export function replicateLearnerSettings({
  collection,
  accessToken,
  fetch,
  retryTime,
  wait,
}: ReplicateLearnerSettingsOptions): RxReplicationState<ClientLearnerSettings, SyncCheckpoint> {
  const headers = { authorization: `Bearer ${accessToken}`, "content-type": "application/json" };
  const stream$ = new Subject<RxReplicationPullStreamItem<ClientLearnerSettings, SyncCheckpoint>>();
  const stop = new AbortController();

  const replication = replicateRxCollection<ClientLearnerSettings, SyncCheckpoint>({
    collection,
    replicationIdentifier: "streetthai-learner-settings-v1",
    live: true,
    retryTime,
    waitForLeadership: false,
    pull: {
      batchSize: 50,
      stream$: stream$.asObservable(),
      handler: async (checkpoint, batchSize) => {
        const response = await fetch("/api/v1/sync/learner-settings/pull", {
          method: "POST",
          headers,
          body: JSON.stringify({ checkpoint: checkpoint ?? null, limit: batchSize }),
        });
        const result = pullResultSchema.parse(await okJson(response));
        return { documents: result.documents, checkpoint: result.checkpoint ?? checkpoint };
      },
    },
    push: {
      batchSize: 50,
      handler: async (rows) => {
        const response = await fetch("/api/v1/sync/learner-settings/push", {
          method: "POST",
          headers,
          body: JSON.stringify(rows),
        });
        return z.array(learnerSettingsDocSchema).parse(await okJson(response));
      },
    },
  });

  void (async () => {
    while (!stop.signal.aborted) {
      try {
        await readStream(fetch, headers, stop.signal, (event, data) => {
          if (event === "ready") stream$.next("RESYNC");
          if (event !== "change") return;
          const { documents, checkpoint } = pullResultSchema.parse(JSON.parse(data));
          if (checkpoint !== null) stream$.next({ documents, checkpoint });
        });
      } catch {
        if (stop.signal.aborted) break;
      }
      await wait(retryTime);
    }
  })();

  void replication.canceled$.subscribe((canceled) => {
    if (canceled) stop.abort();
  });

  return replication;
}

async function okJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new SyncHttpError(response.status);
  return response.json();
}

async function readStream(
  fetch: typeof globalThis.fetch,
  headers: Record<string, string>,
  signal: AbortSignal,
  onEvent: (event: string, data: string) => void,
): Promise<void> {
  const response = await fetch("/api/v1/sync/learner-settings/stream", { headers, signal });
  if (!response.ok || response.body === null) throw new SyncHttpError(response.status);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const frame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const event = /^event: ?(.*)$/m.exec(frame)?.[1] ?? "message";
      const data = [...frame.matchAll(/^data: ?(.*)$/gm)].map((line) => line[1]).join("\n");
      onEvent(event, data);
      boundary = buffer.indexOf("\n\n");
    }
  }
}

class SyncHttpError extends Error {
  override readonly name = "SyncHttpError";

  constructor(status: number) {
    super(`Sync request failed with HTTP ${status}.`);
  }
}
