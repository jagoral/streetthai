import type { WideEventLogger } from "@streetthai/logging";
import { Elysia } from "elysia";
import { z } from "zod";
import { apiBoundary } from "./boundary.ts";

/**
 * Every side effect the API performs, injected by the composition root (or a test).
 */
export type ApiAdapters = {
  now: () => Date;
  logger: WideEventLogger;
};

/**
 * Builds the StreetThai HTTP API under `/api/v1`. Serve it with `api.fetch(request)`; every error
 * answers `{ error: { code, message, issues } }` and every request emits one `api.request` wide
 * event through `logger`.
 */
export function createApi({ now, logger }: ApiAdapters) {
  return new Elysia({ prefix: "/api/v1" })
    .use(apiBoundary(logger))
    .get(
      "/health",
      { response: { 200: z.object({ status: z.literal("ok"), checkedAt: z.iso.datetime() }) } },
      () => ({ status: "ok" as const, checkedAt: now().toISOString() }),
    );
}

/**
 * The API's type, for an Eden Treaty client: `treaty<App>(origin)`.
 */
export type App = ReturnType<typeof createApi>;
