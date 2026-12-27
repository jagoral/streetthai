import {
  checkoutConfigSchema,
  entitlementSnapshotSchema,
  INITIAL_ENTITLEMENT_STATE,
  OFFLINE_ALLOWANCE_DAYS,
  resolveEffectiveEntitlement,
  type EntitlementStore,
} from "@streetthai/entitlements";
import type { WideEventLogger } from "@streetthai/logging";
import { progressAnswerSchema } from "@streetthai/progress";
import { Elysia } from "elysia";
import { z } from "zod";
import { createAuth, type AuthAdapters } from "./auth.ts";
import { apiBoundary } from "./boundary.ts";
import { ApiError, apiErrorBodySchema } from "./errors.ts";
import {
  handlePaddleWebhook,
  paddleWebhookAckSchema,
  type PaddleAdapters,
} from "./paddle-webhook.ts";
import type { ProgressStore } from "./progress-store.ts";
import { handleProgress } from "./progress.ts";

/**
 * Every side effect the API performs, injected by the composition root (or a test).
 */
export interface ApiAdapters {
  now: () => Date;
  generateId: () => string;
  logger: WideEventLogger;
  auth: AuthAdapters;
  entitlements: EntitlementStore;
  paddle: PaddleAdapters;
  progress: ProgressStore;
}

/**
 * Builds the StreetThai HTTP API under `/api/v1`. Serve it with `api.fetch(request)`; every error
 * answers `{ error: { code, message, issues } }` and every request emits one `api.request` wide
 * event through `logger`. Better Auth answers `/api/v1/auth/*`; a route opts into a bearer
 * session with `{ auth: true }` and reads the signed-in `learner`.
 */
export function createApi({
  now,
  generateId,
  logger,
  auth: authAdapters,
  entitlements,
  paddle,
  progress,
}: ApiAdapters) {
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
      "/checkout/config",
      { response: { 200: checkoutConfigSchema } },
      () => paddle.checkoutConfig,
    )
    .post(
      "/webhooks/paddle",
      {
        parse: "none",
        response: {
          200: paddleWebhookAckSchema,
          401: apiErrorBodySchema,
        },
      },
      ({ request, wideEvent }) =>
        handlePaddleWebhook({ request, now, paddle, entitlements, wideEvent }),
    )
    .get(
      "/learner/me",
      { auth: true, response: { 200: z.object({ learnerId: z.string(), email: z.string() }) } },
      ({ learner }) => learner,
    )
    .get(
      "/learner/entitlement",
      { auth: true, response: { 200: entitlementSnapshotSchema } },
      async ({ learner, wideEvent }) => {
        const checkedAt = now();
        const stored = await entitlements.getByLearnerId(learner.learnerId);
        const effective = resolveEffectiveEntitlement(
          stored === null
            ? INITIAL_ENTITLEMENT_STATE
            : {
                status: stored.status,
                expiresAt: stored.expiresAt,
                subscriptionActive: stored.subscriptionActive,
              },
          checkedAt,
        );
        wideEvent.set({
          entitlementStatus: effective.status,
          hasPaidAccess: effective.hasPaidAccess,
        });
        return {
          status: effective.status,
          expiresAt: effective.expiresAt?.toISOString() ?? null,
          passEndedAt: effective.passEndedAt?.toISOString() ?? null,
          checkedAt: checkedAt.toISOString(),
          subscriptionActive: stored?.subscriptionActive ?? false,
          offlineAllowanceDays: OFFLINE_ALLOWANCE_DAYS,
        };
      },
    )
    .post(
      "/learner/progress",
      {
        auth: true,
        parse: "none",
        response: { 200: progressAnswerSchema, 400: apiErrorBodySchema },
      },
      ({ request, learner, wideEvent }) =>
        handleProgress({ request, learnerId: learner.learnerId, now, progress, wideEvent }),
    );
}

/**
 * The API's type, for an Eden Treaty client: `treaty<App>(origin)`.
 */
export type App = ReturnType<typeof createApi>;
