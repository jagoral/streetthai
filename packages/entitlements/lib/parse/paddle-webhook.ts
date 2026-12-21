import { z } from "zod";
import type { PaddlePriceIds } from "../state-machine.ts";

export type PaddleWebhookParseFailure = "invalid_json" | "invalid_envelope";

/**
 * Thrown when a verified Paddle webhook body cannot be decoded as JSON or lacks the standard
 * Paddle envelope fields (`event_id`, `event_type`, `occurred_at`, `data`).
 */
export class PaddleWebhookParseError extends Error {
  override readonly name = "PaddleWebhookParseError";
  readonly reason: PaddleWebhookParseFailure;

  constructor(reason: PaddleWebhookParseFailure, message: string, options?: ErrorOptions) {
    super(message, options);
    this.reason = reason;
  }
}

export type PaddleWebhookIgnoreReason =
  | "irrelevant_event"
  | "non_pass_transaction"
  | "irrelevant_adjustment"
  | "irrelevant_subscription_status"
  | "missing_billing_period";

/**
 * Learner identity and EU Art. 16(m) waiver metadata forwarded in Paddle `custom_data`.
 */
export interface PaddleWebhookCustomData {
  learnerId: string | null;
  art16mConsentedAt: Date | null;
  legalTextDate: string | null;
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
      readonly kind: "subscription.activated";
      readonly subscriptionId: string;
      readonly periodEndsAt: Date;
    })
  | (PaddleWebhookBase & {
      readonly kind: "subscription.renewed";
      readonly subscriptionId: string;
      readonly periodEndsAt: Date;
    })
  | (PaddleWebhookBase & {
      readonly kind: "subscription.canceled";
      readonly subscriptionId: string;
    })
  | (PaddleWebhookBase & {
      readonly kind: "ignored";
      readonly ignoreReason: PaddleWebhookIgnoreReason;
    });

/**
 * Parses a verified raw Paddle webhook JSON body into a strongly typed domain event using `prices`
 * to separate one-time Thailand Pass transactions from recurring Subscription billing cycles.
 */
export function parsePaddleWebhook(rawBody: string, prices: PaddlePriceIds): ParsedPaddleWebhook {
  let decoded: unknown;
  try {
    decoded = JSON.parse(rawBody);
  } catch (error) {
    throw new PaddleWebhookParseError("invalid_json", "Paddle webhook body is not valid JSON.", {
      cause: error,
    });
  }

  const envelopeResult = paddleEnvelopeSchema.safeParse(decoded);
  if (!envelopeResult.success) {
    throw new PaddleWebhookParseError(
      "invalid_envelope",
      "Paddle webhook envelope does not match the expected schema.",
    );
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
      throw new PaddleWebhookParseError(
        "invalid_envelope",
        "Paddle transaction.completed payload is missing required fields.",
      );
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
      throw new PaddleWebhookParseError(
        "invalid_envelope",
        "Paddle adjustment payload is missing required fields.",
      );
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
        ignoreReason: "irrelevant_adjustment",
      };
    }
    return {
      ...base,
      transactionId: adj.transaction_id,
      subscriptionId: null,
      kind: "thailand_pass.refunded",
    };
  }

  if (eventType === "subscription.activated") {
    const parsed = subscriptionSchema.safeParse(data);
    if (!parsed.success) {
      throw new PaddleWebhookParseError(
        "invalid_envelope",
        "Paddle subscription.activated payload is missing required fields.",
      );
    }
    const sub = parsed.data;
    const endsAt = sub.current_billing_period?.ends_at;
    if (endsAt === undefined) {
      return {
        ...base,
        subscriptionId: sub.id,
        kind: "ignored",
        ignoreReason: "missing_billing_period",
      };
    }
    return {
      ...base,
      subscriptionId: sub.id,
      kind: "subscription.activated",
      periodEndsAt: new Date(endsAt),
    };
  }

  if (eventType === "subscription.updated") {
    const parsed = subscriptionSchema.safeParse(data);
    if (!parsed.success) {
      throw new PaddleWebhookParseError(
        "invalid_envelope",
        "Paddle subscription.updated payload is missing required fields.",
      );
    }
    const sub = parsed.data;
    if (sub.status === "canceled") {
      return {
        ...base,
        subscriptionId: sub.id,
        kind: "subscription.canceled",
      };
    }
    if (sub.status === "active" && sub.current_billing_period?.ends_at !== undefined) {
      return {
        ...base,
        subscriptionId: sub.id,
        kind: "subscription.renewed",
        periodEndsAt: new Date(sub.current_billing_period.ends_at),
      };
    }
    return {
      ...base,
      subscriptionId: sub.id,
      kind: "ignored",
      ignoreReason: "irrelevant_subscription_status",
    };
  }

  if (eventType === "subscription.canceled") {
    const parsed = subscriptionSchema.safeParse(data);
    if (!parsed.success) {
      throw new PaddleWebhookParseError(
        "invalid_envelope",
        "Paddle subscription.canceled payload is missing required fields.",
      );
    }
    return {
      ...base,
      subscriptionId: parsed.data.id,
      kind: "subscription.canceled",
    };
  }

  return {
    ...base,
    kind: "ignored",
    ignoreReason: "irrelevant_event",
  };
}

const paddleEnvelopeSchema = z.object({
  event_id: z.string().min(1),
  event_type: z.string().min(1),
  occurred_at: z.iso.datetime(),
  data: z.record(z.string(), z.unknown()),
});

const customDataSchema = z
  .object({
    learnerId: z.string().min(1).optional().catch(undefined),
    art16mConsentedAt: z.iso.datetime().optional().catch(undefined),
    legalTextDate: z.string().min(1).optional().catch(undefined),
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
  status: z.string().min(1).optional(),
  customer_id: z.string().min(1).nullable().optional(),
  current_billing_period: z
    .object({
      ends_at: z.iso.datetime(),
    })
    .nullable()
    .optional(),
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
    },
  };
}
