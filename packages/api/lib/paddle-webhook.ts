import { Elysia, status } from "elysia";
import * as z from "zod";
import { apiErrorBodySchema, type ApiErrorBody } from "./errors.ts";

export type PaddleWebhookRoutesOptions = {
  webhookSecret: string | undefined;
  now: () => Date;
  onEvent: (event: { eventType: string; eventId: string; occurredAt: string }) => void;
};

/**
 * `POST /webhooks/paddle`: verifies the `Paddle-Signature` HMAC over `ts:rawBody` and accepts
 * the event. Spike only: no entitlement logic.
 */
export function paddleWebhookRoutes({ webhookSecret, now, onEvent }: PaddleWebhookRoutesOptions) {
  return new Elysia().post(
    "/webhooks/paddle",
    {
      parse: "none",
      detail: { hide: true },
      response: { 200: z.object({ received: z.literal(true) }), 401: apiErrorBodySchema },
    },
    async ({ request }) => {
      const rawBody = await request.text();
      const signature = parseSignature(request.headers.get("paddle-signature") ?? "");
      const fresh =
        signature !== undefined && Math.abs(now().getTime() / 1000 - signature.ts) < 300;
      if (
        webhookSecret === undefined ||
        !fresh ||
        !(await validSignature(webhookSecret, signature, rawBody))
      ) {
        const body: ApiErrorBody = {
          error: { code: "unauthorized", message: "Invalid Paddle signature.", issues: [] },
        };
        return status(401, body);
      }
      const event = paddleEventSchema.parse(JSON.parse(rawBody));
      onEvent({
        eventType: event.event_type,
        eventId: event.event_id,
        occurredAt: event.occurred_at,
      });
      return { received: true as const };
    },
  );
}

const paddleEventSchema = z.object({
  event_id: z.string(),
  event_type: z.string(),
  occurred_at: z.string(),
});

function parseSignature(header: string): { ts: number; h1: string } | undefined {
  const parts = new Map(header.split(";").map((part) => [part.split("=")[0], part.split("=")[1]]));
  const ts = Number(parts.get("ts"));
  const h1 = parts.get("h1");
  return Number.isFinite(ts) && h1 !== undefined ? { ts, h1 } : undefined;
}

async function validSignature(
  secret: string,
  signature: { ts: number; h1: string },
  rawBody: string,
): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const expected = Uint8Array.from(
    signature.h1.match(/../g)?.map((byte) => Number.parseInt(byte, 16)) ?? [],
  );
  return crypto.subtle.verify("HMAC", key, expected, encoder.encode(`${signature.ts}:${rawBody}`));
}
