import { Elysia, sse } from "elysia";
import * as z from "zod";
import type { authMacro } from "./auth.ts";
import {
  learnerSettingsDocSchema,
  pullResultSchema,
  pushRowSchema,
  syncCheckpointSchema,
  type LearnerSettingsStore,
  type PullResult,
} from "./learner-settings-store.ts";

export type SyncRoutesOptions = {
  auth: ReturnType<typeof authMacro>;
  store: LearnerSettingsStore;
};

/**
 * RxDB HTTP replication for the Learner's `learner_settings` collection: checkpointed pull,
 * conflict-detecting push, and an SSE change stream. Every route is scoped to the signed-in
 * Learner.
 */
export function syncRoutes({ auth, store }: SyncRoutesOptions) {
  return new Elysia({ prefix: "/sync/learner-settings" })
    .use(auth)
    .post(
      "/pull",
      {
        auth: true,
        body: z.object({
          checkpoint: syncCheckpointSchema.nullable(),
          limit: z.number().int().min(1).max(500),
        }),
        response: { 200: pullResultSchema },
      },
      ({ learner, body }) => store.pull(learner.learnerId, body.checkpoint, body.limit),
    )
    .post(
      "/push",
      {
        auth: true,
        body: z.array(pushRowSchema).max(500),
        response: { 200: z.array(learnerSettingsDocSchema) },
      },
      ({ learner, body }) => store.push(learner.learnerId, body),
    )
    .get("/stream", { auth: true }, async function* ({ learner, request }) {
      yield sse({ event: "ready", data: "ready" });
      for await (const batch of changesOf(store, learner.learnerId, request.signal)) {
        yield batch === HEARTBEAT
          ? sse({ event: "heartbeat", data: "" })
          : sse({ event: "change", data: JSON.stringify(batch) });
      }
    });
}

async function* changesOf(
  store: LearnerSettingsStore,
  learnerId: string,
  signal: AbortSignal,
): AsyncGenerator<PullResult | typeof HEARTBEAT> {
  const queue: PullResult[] = [];
  let wake: (() => void) | undefined;
  const unsubscribe = store.subscribe(learnerId, (batch) => {
    queue.push(batch);
    wake?.();
  });
  const onAbort = () => wake?.();
  signal.addEventListener("abort", onAbort);
  try {
    while (!signal.aborted) {
      const batch = queue.shift();
      if (batch !== undefined) {
        yield batch;
        continue;
      }
      const woke = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), HEARTBEAT_MS);
        wake = () => {
          clearTimeout(timer);
          resolve(true);
        };
      });
      wake = undefined;
      if (!woke) yield HEARTBEAT;
    }
  } finally {
    unsubscribe();
    signal.removeEventListener("abort", onAbort);
  }
}

// PLATFORM: Bun.serve closes a connection idle for 10 s and Cloudflare one idle for 100 s.
const HEARTBEAT_MS = 8_000;
const HEARTBEAT = Symbol("heartbeat");
