import { parsePassSubscription, type PassSubscription } from "@streetthai/entitlements";
import { z } from "zod";

/** Reads the product that a price sells. */
export function parseProductOfPrice(body: unknown): string {
  return z.object({ data: z.object({ product_id: z.string().min(1) }) }).parse(body).data
    .product_id;
}

/** Reads the id of a transaction, for Paddle.js. */
export function parseTransactionId(body: unknown): string {
  return z.object({ data: z.object({ id: z.string().min(1) }) }).parse(body).data.id;
}

/** Reads the state of one subscription. */
export function parseSubscription(body: unknown): PassSubscription {
  const subscription = parsePassSubscription(z.object({ data: z.unknown() }).parse(body).data);
  if (subscription === null) throw new PaddleAnswerError("a subscription");
  return subscription;
}

/** One subscription of a list, with what our server wrote on it at the checkout. */
export interface ListedSubscription {
  readonly subscriptionId: string;
  readonly learnerId: string | null;
  readonly place: string | null;
}

export interface SubscriptionPage {
  readonly subscriptions: readonly ListedSubscription[];
  readonly next: string | null;
}

export function parseSubscriptionPage(body: unknown): SubscriptionPage {
  const { data, meta } = subscriptionPageSchema.parse(body);
  return {
    subscriptions: data.map(({ id, custom_data }) => ({
      subscriptionId: id,
      learnerId: custom_data?.learnerId ?? null,
      place: custom_data?.place ?? null,
    })),
    next: meta?.pagination.has_more === true ? meta.pagination.next : null,
  };
}

/** One transaction of a subscription: a payment that went through, or one that Paddle works on. */
export interface TransactionAnswer {
  readonly transactionId: string;
  readonly takenAt: Date | null;
  readonly periodStartsAt: Date | null;
  readonly isCharging: boolean;
}

/** Reads the transactions that cost something. */
export function parseTransactions(body: unknown): readonly TransactionAnswer[] {
  return z
    .object({ data: z.array(transactionSchema) })
    .parse(body)
    .data.filter(({ details }) => Number(details.totals.grand_total) > 0)
    .map(({ id, status, billing_period, payments }) => {
      const capturedAt = payments.find((payment) => payment.status === "captured")?.captured_at;
      return {
        transactionId: id,
        takenAt: capturedAt ? new Date(capturedAt) : null,
        periodStartsAt: billing_period ? new Date(billing_period.starts_at) : null,
        isCharging: status === "billed",
      };
    });
}

/** Reads which transactions somebody asked to give back, also when Paddle has not approved it yet. */
export function parseGivenBack(body: unknown): ReadonlySet<string> {
  const { data } = z.object({ data: z.array(adjustmentSchema) }).parse(body);
  return new Set(
    data.filter(({ action }) => action === "refund").map(({ transaction_id }) => transaction_id),
  );
}

/** Reads why Paddle refused, without its text, which can repeat what was sent. */
export function parsePaddleRefusal(body: unknown): string {
  return refusalSchema.parse(body).error.code;
}

/** An answer of Paddle that we cannot read. */
export class PaddleAnswerError extends Error {
  constructor(expected: string) {
    super(`Paddle did not answer with ${expected}`);
    this.name = "PaddleAnswerError";
  }
}

const customDataSchema = z
  .object({ learnerId: z.string().optional(), place: z.string().optional() })
  .nullish()
  .catch(null);

const subscriptionPageSchema = z.object({
  data: z.array(z.object({ id: z.string(), custom_data: customDataSchema })),
  meta: z.object({ pagination: z.object({ has_more: z.boolean(), next: z.string() }) }).optional(),
});

const transactionSchema = z.object({
  id: z.string(),
  status: z.string(),
  billing_period: z.object({ starts_at: z.iso.datetime() }).nullish(),
  details: z.object({ totals: z.object({ grand_total: z.string() }) }),
  payments: z
    .array(z.object({ status: z.string(), captured_at: z.iso.datetime().nullish() }))
    .default([]),
});

const adjustmentSchema = z.object({ action: z.string(), transaction_id: z.string() });

const refusalSchema = z
  .object({ error: z.object({ code: z.string() }) })
  .catch({ error: { code: "unknown" } });
