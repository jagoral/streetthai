import { z } from "zod";
import { paddleSubscriptionStatuses, type PassSubscription } from "../monthly-pass.ts";
import type { PaddlePriceIds } from "../state-machine.ts";

export type PaddleWebhookParseFailure = "invalid_json" | "invalid_envelope" | "invalid_payload";

/**
 * Validly signed Paddle webhook payload that failed JSON decoding or schema validation; logged as
 * a wide-event anomaly and acknowledged with `200` to prevent Paddle retry storms.
 */
export interface MalformedPaddleWebhook {
  readonly kind: "malformed";
  readonly parseReason: PaddleWebhookParseFailure;
  readonly eventId: string | null;
  readonly eventType: string | null;
}

export type PaddleWebhookIgnoreReason =
  | "irrelevant_event"
  | "non_pass_transaction"
  | "irrelevant_adjustment"
  | "rejected_refund";

/**
 * Learner identity and EU Art. 16(m) waiver metadata forwarded in Paddle `custom_data`.
 */
export interface PaddleWebhookCustomData {
  learnerId: string | null;
  art16mConsentedAt: Date | null;
  legalTextDate: string | null;
  timeZone: string | null;
  /** Where our server made the checkout, or `null` when it did not make it. */
  place: string | null;
}

export interface PaddleWebhookBase {
  readonly eventId: string;
  readonly eventType: string;
  readonly occurredAt: Date;
  readonly transactionId: string | null;
  readonly subscriptionId: string | null;
  readonly customerId: string | null;
  readonly customData: PaddleWebhookCustomData;
}

/**
 * Parsed Paddle Billing v1 webhook classified for the Entitlement state machine.
 */
export type ParsedPaddleWebhook =
  | (PaddleWebhookBase & {
      readonly kind: "thailand_pass.activated";
      readonly transactionId: string;
    })
  | (PaddleWebhookBase & {
      readonly kind: "thailand_pass.refunded";
      readonly transactionId: string;
    })
  | (PaddleWebhookBase & {
      readonly kind: "subscription.changed";
      readonly subscriptionId: string;
      readonly subscription: PassSubscription;
    })
  | (PaddleWebhookBase & {
      readonly kind: "ignored";
      readonly ignoreReason: PaddleWebhookIgnoreReason;
    });

/**
 * Discriminated result returned by `parsePaddleWebhook`: either a valid `ParsedPaddleWebhook`
 * ready for persistence or a `MalformedPaddleWebhook` to log as an anomaly and acknowledge.
 */
export type PaddleWebhookParseResult = ParsedPaddleWebhook | MalformedPaddleWebhook;

/**
 * Parses a verified raw Paddle webhook JSON body into a strongly typed domain event using `prices`
 * to separate one-time Thailand Pass transactions from recurring Subscription billing cycles.
 * Returns `{ kind: "malformed", ... }` rather than throwing so callers can emit a wide-event
 * anomaly and return `200` to prevent retry storms.
 */
export function parsePaddleWebhook(
  rawBody: string,
  prices: PaddlePriceIds,
): PaddleWebhookParseResult {
  let decoded: unknown;
  try {
    decoded = JSON.parse(rawBody);
  } catch {
    return {
      kind: "malformed",
      parseReason: "invalid_json",
      eventId: null,
      eventType: null,
    };
  }

  const envelopeResult = paddleEnvelopeSchema.safeParse(decoded);
  if (!envelopeResult.success) {
    const partial = partialEnvelopeIdentitySchema.parse(decoded);
    return {
      kind: "malformed",
      parseReason: "invalid_envelope",
      eventId: partial.event_id ?? null,
      eventType: partial.event_type ?? null,
    };
  }

  const {
    event_id: eventId,
    event_type: eventType,
    occurred_at: occurredAtIso,
    data,
  } = envelopeResult.data;
  const occurredAt = new Date(occurredAtIso);
  const common = extractCommonFields(data);
  const base: PaddleWebhookBase = {
    eventId,
    eventType,
    occurredAt,
    transactionId: common.transactionId,
    subscriptionId: common.subscriptionId,
    customerId: common.customerId,
    customData: common.customData,
  };

  if (eventType === "transaction.completed") {
    const parsed = transactionCompletedSchema.safeParse(data);
    if (!parsed.success) {
      return {
        kind: "malformed",
        parseReason: "invalid_payload",
        eventId,
        eventType,
      };
    }
    const tx = parsed.data;
    const isThailandPass =
      (tx.subscription_id === null || tx.subscription_id === undefined) &&
      tx.items.some((item) => item.price.id === prices.pass90d);
    if (!isThailandPass) {
      return {
        ...base,
        transactionId: tx.id,
        subscriptionId: tx.subscription_id ?? null,
        kind: "ignored",
        ignoreReason: "non_pass_transaction",
      };
    }
    return {
      ...base,
      transactionId: tx.id,
      subscriptionId: null,
      kind: "thailand_pass.activated",
    };
  }

  if (eventType === "adjustment.created" || eventType === "adjustment.updated") {
    const parsed = adjustmentSchema.safeParse(data);
    if (!parsed.success) {
      return {
        kind: "malformed",
        parseReason: "invalid_payload",
        eventId,
        eventType,
      };
    }
    const adj = parsed.data;
    const isApprovedPassRefund =
      adj.action === "refund" &&
      adj.status === "approved" &&
      (adj.subscription_id === null || adj.subscription_id === undefined);
    if (!isApprovedPassRefund) {
      return {
        ...base,
        transactionId: adj.transaction_id,
        subscriptionId: adj.subscription_id ?? null,
        kind: "ignored",
        ignoreReason:
          adj.action === "refund" && adj.status === "rejected"
            ? "rejected_refund"
            : "irrelevant_adjustment",
      };
    }
    return {
      ...base,
      transactionId: adj.transaction_id,
      subscriptionId: null,
      kind: "thailand_pass.refunded",
    };
  }

  if (eventType.startsWith("subscription.")) {
    const subscription = parsePassSubscription(data);
    if (subscription === null) {
      return {
        kind: "malformed",
        parseReason: "invalid_payload",
        eventId,
        eventType,
      };
    }
    return {
      ...base,
      subscriptionId: subscription.subscriptionId,
      kind: "subscription.changed",
      subscription,
    };
  }

  return {
    ...base,
    kind: "ignored",
    ignoreReason: "irrelevant_event",
  };
}

/** Reads the whole state of a subscription from a message or an answer of Paddle, or `null` when it has none. */
export function parsePassSubscription(data: unknown): PassSubscription | null {
  const parsed = subscriptionSchema.safeParse(data);
  if (!parsed.success) return null;
  const { id, status, customer_id, updated_at, current_billing_period, scheduled_change } =
    parsed.data;
  return {
    subscriptionId: id,
    customerId: customer_id ?? null,
    status,
    period: current_billing_period
      ? {
          startsAt: new Date(current_billing_period.starts_at),
          endsAt: new Date(current_billing_period.ends_at),
        }
      : null,
    isEndPlanned: scheduled_change?.action === "cancel",
    changedAt: new Date(updated_at),
  };
}

const paddleEnvelopeSchema = z.object({
  event_id: z.string().min(1),
  event_type: z.string().min(1),
  occurred_at: z.iso.datetime(),
  data: z.record(z.string(), z.unknown()),
});

const partialEnvelopeIdentitySchema = z
  .object({
    event_id: z.string().min(1).optional().catch(undefined),
    event_type: z.string().min(1).optional().catch(undefined),
  })
  .catch({});

const customDataSchema = z
  .object({
    learnerId: z.string().min(1).optional().catch(undefined),
    art16mConsentedAt: z.iso.datetime().optional().catch(undefined),
    legalTextDate: z.string().min(1).optional().catch(undefined),
    timeZone: z.string().min(1).optional().catch(undefined),
    place: z.string().min(1).optional().catch(undefined),
  })
  .catch({});

const commonDataSchema = z
  .object({
    customer_id: z.string().min(1).nullable().optional().catch(null),
    transaction_id: z.string().min(1).nullable().optional().catch(null),
    subscription_id: z.string().min(1).nullable().optional().catch(null),
    custom_data: z.unknown().optional(),
  })
  .catch({});

const transactionCompletedSchema = z.object({
  id: z.string().min(1),
  customer_id: z.string().min(1).nullable().optional(),
  subscription_id: z.string().min(1).nullable().optional(),
  items: z.array(
    z.object({
      price: z.object({
        id: z.string().min(1),
      }),
    }),
  ),
});

const adjustmentSchema = z.object({
  transaction_id: z.string().min(1),
  action: z.string().min(1),
  status: z.string().min(1),
  subscription_id: z.string().min(1).nullable().optional(),
  customer_id: z.string().min(1).nullable().optional(),
});

const subscriptionSchema = z.object({
  id: z.string().min(1),
  status: z.enum(paddleSubscriptionStatuses),
  customer_id: z.string().min(1).nullish(),
  updated_at: z.iso.datetime(),
  current_billing_period: z
    .object({ starts_at: z.iso.datetime(), ends_at: z.iso.datetime() })
    .nullish(),
  scheduled_change: z.object({ action: z.string() }).nullish(),
});

interface CommonFields {
  transactionId: string | null;
  subscriptionId: string | null;
  customerId: string | null;
  customData: PaddleWebhookCustomData;
}

function extractCommonFields(data: Record<string, unknown>): CommonFields {
  const parsed = commonDataSchema.parse(data);
  const custom = customDataSchema.parse(parsed.custom_data);
  return {
    transactionId: parsed.transaction_id ?? null,
    subscriptionId: parsed.subscription_id ?? null,
    customerId: parsed.customer_id ?? null,
    customData: {
      learnerId: custom.learnerId ?? null,
      art16mConsentedAt:
        custom.art16mConsentedAt === undefined ? null : new Date(custom.art16mConsentedAt),
      legalTextDate: custom.legalTextDate ?? null,
      timeZone: custom.timeZone ?? null,
      place: custom.place ?? null,
    },
  };
}
