import { openapi } from "@elysia/openapi";
import type { LanguageModel } from "ai";
import { Elysia, NotFound } from "elysia";
import * as z from "zod";
import { audioClipRoutes } from "./audio-clips.ts";
import { authMacro, type AccessTokenVerifier } from "./auth.ts";
import { authHandoffRoutes, type AuthHandoff } from "./auth-handoff.ts";
import { paddleWebhookRoutes, type PaddleWebhookRoutesOptions } from "./paddle-webhook.ts";
import { captureRoutes } from "./capture.ts";
import { errorTranslator } from "./errors.ts";
import type { LearnerSettingsStore } from "./learner-settings-store.ts";
import { learnerRoutes } from "./learner.ts";
import { memoryBankRoutes } from "./memory-bank.ts";
import { syncRoutes } from "./sync.ts";

/**
 * Every side effect the API performs, injected by the composition root (or a test).
 */
export type ApiAdapters = {
  now: () => Date;
  generateId: () => string;
  languageModel: LanguageModel;
  verifyAccessToken: AccessTokenVerifier;
  learnerSettingsStore: LearnerSettingsStore;
  /** Better Auth (or any) handler served under `/api/v1/auth/*`, with the request untouched. */
  authHandler?: (request: Request) => Promise<Response>;
  authHandoff?: AuthHandoff;
  paddleWebhook?: Omit<PaddleWebhookRoutesOptions, "now">;
};

/**
 * Builds the StreetThai HTTP API under `/api/v1`, with its OpenAPI document at
 * `/api/v1/openapi/json`. Serve it with `api.fetch(request)`.
 */
export function createApi({
  now,
  generateId,
  languageModel,
  verifyAccessToken,
  learnerSettingsStore,
  authHandler,
  authHandoff,
  paddleWebhook,
}: ApiAdapters) {
  const auth = authMacro(verifyAccessToken);

  return new Elysia({ prefix: "/api/v1" })
    .use(errorTranslator)
    .use(
      openapi({
        documentation: {
          info: { title: "StreetThai API", version: "1" },
          components: {
            securitySchemes: {
              bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
            },
          },
        },
      }),
    )
    .get(
      "/health",
      {
        response: {
          200: z.object({ status: z.literal("ok"), checkedAt: z.iso.datetime() }),
        },
      },
      () => ({ status: "ok" as const, checkedAt: now().toISOString() }),
    )
    .use(learnerRoutes({ auth, now }))
    .use(memoryBankRoutes({ auth, now, generateId }))
    .use(captureRoutes({ languageModel }))
    .use(audioClipRoutes())
    .use(syncRoutes({ auth, store: learnerSettingsStore }))
    .use(authHandoffRoutes({ auth, authHandoff }))
    .use(
      paddleWebhookRoutes({
        webhookSecret: paddleWebhook?.webhookSecret,
        onEvent: paddleWebhook?.onEvent ?? (() => {}),
        now,
      }),
    )
    .all("/auth/*", { parse: "none", detail: { hide: true } }, ({ request }) => {
      if (authHandler === undefined) throw new NotFound();
      return authHandler(request);
    });
}

/**
 * The API's type, for an Eden Treaty client: `treaty<App>(origin)`.
 */
export type App = ReturnType<typeof createApi>;
