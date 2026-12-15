import type { WideEventLogger } from "@streetthai/logging";
import { Elysia } from "elysia";
import { z } from "zod";
import { createAuth, type AuthAdapters } from "./auth.ts";
import { apiBoundary } from "./boundary.ts";
import { ApiError, apiErrorBodySchema } from "./errors.ts";

/**
 * Every side effect the API performs, injected by the composition root (or a test).
 */
export interface ApiAdapters {
  now: () => Date;
  generateId: () => string;
  logger: WideEventLogger;
  auth: AuthAdapters;
}

/**
 * Builds the StreetThai HTTP API under `/api/v1`. Serve it with `api.fetch(request)`; every error
 * answers `{ error: { code, message, issues } }` and every request emits one `api.request` wide
 * event through `logger`. Better Auth answers `/api/v1/auth/*`; a route opts into a bearer
 * session with `{ auth: true }` and reads the signed-in `learner`.
 */
export function createApi({ now, generateId, logger, auth: authAdapters }: ApiAdapters) {
  const auth = createAuth({ ...authAdapters, generateId });

  return new Elysia({ prefix: "/api/v1" })
    .use(apiBoundary(logger))
    .macro({
      auth: {
        response: { 401: apiErrorBodySchema },
        async derive({ request, wideEvent }) {
          const learner = await auth.learnerFor(request.headers);
          if (learner === null) {
            throw new ApiError("unauthorized", "Sign in to continue.");
          }
          wideEvent.set({ learnerId: learner.learnerId });
          return { learner };
        },
      },
    })
    .all("/auth/*", { parse: "none" }, ({ request, wideEvent }) => auth.handle(request, wideEvent))
    .get(
      "/health",
      { response: { 200: z.object({ status: z.literal("ok"), checkedAt: z.iso.datetime() }) } },
      () => ({ status: "ok" as const, checkedAt: now().toISOString() }),
    )
    .get(
      "/learner/me",
      { auth: true, response: { 200: z.object({ learnerId: z.string(), email: z.string() }) } },
      ({ learner }) => learner,
    );
}

/**
 * The API's type, for an Eden Treaty client: `treaty<App>(origin)`.
 */
export type App = ReturnType<typeof createApi>;
