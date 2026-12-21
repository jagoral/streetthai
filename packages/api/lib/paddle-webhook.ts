import {
  parsePaddleWebhook,
  verifyPaddleSignature,
  type CheckoutConfig,
  type EntitlementStore,
} from "@streetthai/entitlements";
import type { WideEventFields } from "@streetthai/logging";
import { z } from "zod";
import { ApiError } from "./errors.ts";

/**
 * Paddle runtime secrets and public checkout config injected into `createApi`.
 */
export interface PaddleAdapters {
  webhookSecret: string;
  checkoutConfig: CheckoutConfig;
}

/**
 * Response body acknowledged to Paddle for accepted webhook deliveries.
 */
export const paddleWebhookAckSchema = z.object({
  received: z.literal(true),
  result: z.enum(["applied", "ignored", "duplicate"]),
});

export type PaddleWebhookAck = z.infer<typeof paddleWebhookAckSchema>;

/**
 * Dependencies passed to `handlePaddleWebhook` from `createApi`.
 */
export interface PaddleWebhookHandlerContext {
  request: Request;
  now: () => Date;
  paddle: PaddleAdapters;
  entitlements: EntitlementStore;
  wideEvent: { set: (fields: WideEventFields) => void };
}

/**
 * Handles `POST /api/v1/webhooks/paddle` over the exact raw request body (`parse: "none"`):
 * verifies HMAC-SHA256 signature (`401` on failure), parses the Paddle envelope (`200` + anomaly
 * on malformed payloads to prevent retry storms), runs 1-transaction idempotent ingestion (`500`
 * on DB errors so Paddle retries, `200` on applied/duplicate/ignored), and populates the
 * `webhook.paddle` wide event with every branch decision and anomaly signal.
 */
export async function handlePaddleWebhook({
  request,
  now,
  paddle,
  entitlements,
  wideEvent,
}: PaddleWebhookHandlerContext): Promise<PaddleWebhookAck> {
  wideEvent.set({ op: "webhook.paddle" });

  const rawBody = await request.text();
  const receivedAt = now();
  const signatureValid = verifyPaddleSignature({
    rawBody,
    signatureHeader: request.headers.get("paddle-signature"),
    secret: paddle.webhookSecret,
    now: receivedAt,
  });

  if (!signatureValid) {
    wideEvent.set({ rejectionReason: "bad_signature" });
    throw new ApiError("unauthorized", "Invalid Paddle webhook signature.");
  }

  const parsed = parsePaddleWebhook(rawBody, paddle.checkoutConfig.prices);
  if (parsed.kind === "malformed") {
    wideEvent.set({
      result: "ignored",
      ignoreReason: "malformed_payload",
      parseReason: parsed.parseReason,
      entitlementChanged: false,
      webhookAnomaly: true,
      ...(parsed.eventId !== null ? { webhookEventId: parsed.eventId } : {}),
      ...(parsed.eventType !== null ? { eventType: parsed.eventType } : {}),
    });
    return { received: true, result: "ignored" };
  }

  wideEvent.set({
    webhookEventId: parsed.eventId,
    eventType: parsed.eventType,
  });

  const outcome = await entitlements.ingestPaddleWebhook(parsed, receivedAt);

  if (outcome.result === "applied") {
    wideEvent.set({
      learnerId: outcome.learnerId,
      result: outcome.result,
      entitlementChanged: outcome.entitlementChanged,
      previousEntitlement: outcome.previousEntitlement,
      newEntitlement: outcome.newEntitlement,
      previousExpiresAt: outcome.previousExpiresAt?.toISOString() ?? null,
      newExpiresAt: outcome.newExpiresAt?.toISOString() ?? null,
      concurrentAnomaly: outcome.concurrentAnomaly,
      webhookAnomaly: outcome.concurrentAnomaly,
      hasArt16mConsent: outcome.hasArt16mConsent,
    });
  } else if (outcome.result === "duplicate") {
    wideEvent.set({
      result: outcome.result,
      duplicateReason: outcome.duplicateReason,
      entitlementChanged: false,
    });
  } else {
    wideEvent.set({
      result: outcome.result,
      entitlementChanged: false,
      webhookAnomaly: outcome.webhookAnomaly,
      ...(outcome.ignoreReason !== null ? { ignoreReason: outcome.ignoreReason } : {}),
      ...(outcome.rejectionReason !== null ? { rejectionReason: outcome.rejectionReason } : {}),
    });
  }

  return { received: true, result: outcome.result };
}
