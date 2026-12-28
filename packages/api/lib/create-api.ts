import {
  checkoutConfigSchema,
  entitlementSnapshotSchema,
  freeDaysFor,
  INITIAL_ENTITLEMENT_STATE,
  isRunning,
  OFFLINE_ALLOWANCE_DAYS,
  passOpenUntil,
  resolveEffectiveEntitlement,
  type EntitlementSnapshot,
  type EntitlementStore,
  type PassSnapshot,
  type StoredEntitlement,
} from "@streetthai/entitlements";
import type { WideEventLogger } from "@streetthai/logging";
import { progressAnswerSchema } from "@streetthai/progress";
import { Elysia } from "elysia";
import { z } from "zod";
import { createAuth, type AuthAdapters } from "./auth.ts";
import { apiBoundary } from "./boundary.ts";
import { ApiError, apiErrorBodySchema, sessionEnded } from "./errors.ts";
import {
  handlePaddleWebhook,
  paddleWebhookAckSchema,
  type PaddleAdapters,
} from "./paddle-webhook.ts";
import type { PaddleSubscriptions } from "./paddle-subscriptions.ts";
import { isNewsOverdue, type PassChangeOutcome, type PassKeeper } from "./pass-keeper.ts";
import type { ProgressStore } from "./progress-store.ts";
import { handleProgress } from "./progress.ts";
import { isTimeZone } from "./time-in-zone.ts";

/** What the API needs for the monthly Thailand Pass. */
export interface PassAdapters {
  /** Whether the monthly Pass is for sale. One that runs can always be cancelled. */
  isOffered: boolean;
  paddle: Pick<PaddleSubscriptions, "createCheckout" | "createCardChange">;
  /** The one server that works on subscriptions, or `null` in a place that must not, such as a preview. */
  keeper: {
    place: string;
    pass: Omit<PassKeeper, "look">;
    /** Asks for a look soon, without waiting for it. */
    wake: () => void;
  } | null;
}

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
  pass: PassAdapters;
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
  pass,
  progress,
}: ApiAdapters) {
  const auth = createAuth({ ...authAdapters, generateId });

  async function snapshotOf(learnerId: string): Promise<EntitlementSnapshot> {
    const checkedAt = now();
    let stored = await entitlements.getByLearnerId(learnerId);
    if (stored !== null && isNewsOverdue(stored, checkedAt) && pass.keeper !== null) {
      await pass.keeper.pass.settle(learnerId).catch(() => {});
      stored = await entitlements.getByLearnerId(learnerId);
    }
    const effective = resolveEffectiveEntitlement(
      stored === null ? INITIAL_ENTITLEMENT_STATE : { ...stored, expiresAt: passOpenUntil(stored) },
      checkedAt,
    );
    const isEnded = effective.passEndedAt !== null;
    return {
      status: effective.status,
      expiresAt: effective.expiresAt?.toISOString() ?? null,
      passEndedAt: isEnded ? (stored?.expiresAt?.toISOString() ?? null) : null,
      checkedAt: checkedAt.toISOString(),
      subscriptionActive: stored?.subscriptionActive ?? false,
      offlineAllowanceDays: stored?.paddleStatus === "trialing" ? 0 : OFFLINE_ALLOWANCE_DAYS,
      pass: passSnapshotOf(stored),
      freeDays: freeDaysFor(stored, checkedAt),
    };
  }

  function keeperOrNotFound() {
    if (pass.keeper === null)
      throw new ApiError("not-found", "The Thailand Pass is not sold here.");
    return pass.keeper;
  }

  /** The page after a change. It shows a change only when Paddle did it. */
  async function answerChange(learnerId: string, outcome: PassChangeOutcome) {
    if (outcome === "done") {
      keeperOrNotFound().wake();
      return snapshotOf(learnerId);
    }
    if (outcome === "refused") {
      throw new ApiError("payment-service", "It did not work. Nothing was changed. Try again.");
    }
    throw new ApiError(
      "conflict",
      outcome === "locked"
        ? "In the last 30 minutes before a payment nothing can be changed."
        : "No Thailand Pass runs on this account.",
    );
  }

  return new Elysia({ prefix: "/api/v1" })
    .use(apiBoundary(logger))
    .macro({
      auth: {
        response: { 401: apiErrorBodySchema },
        async derive({ request, wideEvent }) {
          const learner = await auth.learnerFor(request.headers);
          if (learner === null) {
            if (/^Bearer \S/i.test(request.headers.get("authorization") ?? ""))
              throw sessionEnded();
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
    .get("/checkout/config", { response: { 200: checkoutConfigSchema } }, () => ({
      ...paddle.checkoutConfig,
      isMonthlyPassOffered: pass.isOffered && pass.keeper !== null,
    }))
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
        handlePaddleWebhook({ request, now, paddle, entitlements, keeper: pass.keeper, wideEvent }),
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
        const snapshot = await snapshotOf(learner.learnerId);
        wideEvent.set({
          entitlementStatus: snapshot.status,
          hasPaidAccess: snapshot.status !== "free",
          passPhase: snapshot.pass?.phase ?? null,
        });
        return snapshot;
      },
    )
    .post(
      "/learner/pass/checkout",
      {
        auth: true,
        body: passAgreementSchema,
        response: {
          200: z.object({ transactionId: z.string() }),
          404: apiErrorBodySchema,
          409: apiErrorBodySchema,
          502: apiErrorBodySchema,
        },
      },
      async ({ body, learner, wideEvent }) => {
        wideEvent.set({ op: "pass.checkout" });
        const { place } = keeperOrNotFound();
        if (!pass.isOffered) throw new ApiError("not-found", "The Thailand Pass is not sold here.");
        const row = await entitlements.openRow(learner.learnerId, body.timeZone, now());
        const freeDays = freeDaysFor(row, now());
        const isShownRight = body.freeDays === freeDays;
        const hasPass = row !== null && isRunning(row.paddleStatus);
        wideEvent.set({ freeDays, isShownRight, hasPass });
        if (row === null || hasPass || !isShownRight) {
          throw new ApiError(
            "conflict",
            hasPass
              ? "The Thailand Pass runs on this account already."
              : "The free days of this account are not what the page says.",
          );
        }
        const agreement = {
          learnerId: learner.learnerId,
          place,
          art16mConsentedAt: now().toISOString(),
          legalTextDate: body.legalTextDate,
          timeZone: body.timeZone,
        };
        return askPaddle(async () => ({
          transactionId: await pass.paddle.createCheckout(agreement, freeDays),
        }));
      },
    )
    .post(
      "/learner/pass/cancel",
      { auth: true, response: passChangeResponses },
      async ({ learner, wideEvent }) => {
        const outcome = await keeperOrNotFound().pass.cancel(learner.learnerId);
        wideEvent.set({ op: "pass.cancel", outcome });
        return answerChange(learner.learnerId, outcome);
      },
    )
    .post(
      "/learner/pass/turn-on-again",
      { auth: true, response: passChangeResponses },
      async ({ learner, wideEvent }) => {
        const outcome = await keeperOrNotFound().pass.turnOnAgain(learner.learnerId);
        wideEvent.set({ op: "pass.turn_on_again", outcome });
        return answerChange(learner.learnerId, outcome);
      },
    )
    .post(
      "/learner/pass/card",
      {
        auth: true,
        response: {
          200: z.object({ transactionId: z.string() }),
          404: apiErrorBodySchema,
          409: apiErrorBodySchema,
          502: apiErrorBodySchema,
        },
      },
      async ({ learner, wideEvent }) => {
        wideEvent.set({ op: "pass.card" });
        keeperOrNotFound();
        const row = await entitlements.getByLearnerId(learner.learnerId);
        const subscriptionId = row?.paddleSubscriptionId ?? null;
        if (row === null || subscriptionId === null || !isRunning(row.paddleStatus)) {
          throw new ApiError("conflict", "No Thailand Pass runs on this account.");
        }
        return askPaddle(async () => ({
          transactionId: await pass.paddle.createCardChange(subscriptionId),
        }));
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

function passSnapshotOf(row: StoredEntitlement | null): PassSnapshot | null {
  if (row === null || row.paddleStatus === null) return null;
  const phases = {
    trialing: "free_days",
    active: "paid",
    past_due: "payment_refused",
    paused: "ended",
    canceled: "ended",
  } as const;
  return {
    phase: phases[row.paddleStatus],
    endsAt: row.expiresAt?.toISOString() ?? null,
    isCancelled: row.cancelAskedAt !== null,
  };
}

async function askPaddle<Answer>(ask: () => Promise<Answer>): Promise<Answer> {
  try {
    return await ask();
  } catch (error) {
    throw new ApiError("payment-service", "The payment service did not answer. Try again.", {
      cause: error,
    });
  }
}

const passAgreementSchema = z.object({
  hasAgreed: z.literal(true),
  /** What the page said. A checkout with other free days is not made. */
  freeDays: z.int().nonnegative(),
  legalTextDate: z.string().min(1).max(40),
  timeZone: z.string().max(64).refine(isTimeZone, { error: "is not a time zone" }),
});

const passChangeResponses = {
  200: entitlementSnapshotSchema,
  404: apiErrorBodySchema,
  409: apiErrorBodySchema,
  502: apiErrorBodySchema,
};
