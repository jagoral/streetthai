import { describe, expect, test } from "vitest";
import {
  memoryEntitlementStore,
  MS_PER_DAY,
  parsePaddleWebhook,
  signPaddleWebhook,
  verifyPaddleSignature,
  type PaddlePriceIds,
  type ParsedPaddleWebhook,
} from "../index.ts";

const prices: PaddlePriceIds = {
  pass90d: "pri_pass_90d",
  monthly: "pri_monthly",
  annual: "pri_annual",
};

const day = (n: number) => new Date(Date.UTC(2026, 5, 1) + n * MS_PER_DAY);
const secret = "pdl_ntfset_test_secret_123";

describe("Paddle HMAC signature verification", () => {
  test("accepts a valid signature within timestamp tolerance", () => {
    const rawBody = JSON.stringify({ event_id: "evt_1" });
    const now = day(0);
    const ts = Math.floor(now.getTime() / 1000);
    const header = signPaddleWebhook({ rawBody, secret, timestampSeconds: ts });

    expect(verifyPaddleSignature({ rawBody, signatureHeader: header, secret, now })).toBe(true);
  });

  test("accepts when one of multiple rotated h1 signatures matches", () => {
    const rawBody = JSON.stringify({ event_id: "evt_rot" });
    const now = day(0);
    const ts = Math.floor(now.getTime() / 1000);
    const valid = signPaddleWebhook({ rawBody, secret, timestampSeconds: ts });
    const h1 = valid.split(";")[1] ?? "";
    const rotatedHeader = `ts=${ts};h1=${"0".repeat(64)};${h1}`;

    expect(verifyPaddleSignature({ rawBody, signatureHeader: rotatedHeader, secret, now })).toBe(
      true,
    );
  });

  test("rejects tampered body, wrong secret, missing header, or stale timestamp", () => {
    const rawBody = JSON.stringify({ event_id: "evt_2" });
    const now = day(0);
    const ts = Math.floor(now.getTime() / 1000);
    const header = signPaddleWebhook({ rawBody, secret, timestampSeconds: ts });

    expect(
      verifyPaddleSignature({ rawBody: `${rawBody} `, signatureHeader: header, secret, now }),
    ).toBe(false);
    expect(verifyPaddleSignature({ rawBody, signatureHeader: header, secret: "wrong", now })).toBe(
      false,
    );
    expect(verifyPaddleSignature({ rawBody, signatureHeader: null, secret, now })).toBe(false);
    expect(
      verifyPaddleSignature({
        rawBody,
        signatureHeader: signPaddleWebhook({ rawBody, secret, timestampSeconds: ts - 600 }),
        secret,
        now,
      }),
    ).toBe(false);
  });
});

describe("Paddle webhook parser", () => {
  test("parses Thailand Pass transaction.completed with EU Art. 16(m) consent", () => {
    const payload = JSON.stringify({
      event_id: "evt_pass_1",
      event_type: "transaction.completed",
      occurred_at: "2026-06-01T10:00:00.000Z",
      data: {
        id: "txn_pass_1",
        customer_id: "ctm_1",
        subscription_id: null,
        custom_data: {
          learnerId: "learner-1",
          art16mConsentedAt: "2026-06-01T09:59:30.000Z",
          legalTextDate: "6 Dec 2026",
        },
        items: [{ price: { id: prices.pass90d } }],
      },
    });

    const parsed = parsePaddleWebhook(payload, prices);

    expect(parsed).toEqual({
      kind: "thailand_pass.activated",
      eventId: "evt_pass_1",
      eventType: "transaction.completed",
      occurredAt: new Date("2026-06-01T10:00:00.000Z"),
      transactionId: "txn_pass_1",
      subscriptionId: null,
      customerId: "ctm_1",
      customData: {
        learnerId: "learner-1",
        timeZone: null,
        place: null,
        art16mConsentedAt: new Date("2026-06-01T09:59:30.000Z"),
        legalTextDate: "6 Dec 2026",
      },
    });
  });

  test("ignores transaction.completed for subscription billing cycles so they never grant a pass", () => {
    const payload = JSON.stringify({
      event_id: "evt_sub_txn_1",
      event_type: "transaction.completed",
      occurred_at: "2026-06-01T10:00:00.000Z",
      data: {
        id: "txn_sub_1",
        subscription_id: "sub_1",
        items: [{ price: { id: prices.monthly } }],
      },
    });

    const parsed = parsePaddleWebhook(payload, prices);

    expect(parsed).toMatchObject({ kind: "ignored", ignoreReason: "non_pass_transaction" });
  });

  test("marks irrelevant Paddle event types as ignored", () => {
    const payload = JSON.stringify({
      event_id: "evt_customer_1",
      event_type: "customer.created",
      occurred_at: "2026-06-01T10:00:00.000Z",
      data: { id: "ctm_1" },
    });

    const parsed = parsePaddleWebhook(payload, prices);

    expect(parsed).toMatchObject({ kind: "ignored", ignoreReason: "irrelevant_event" });
  });

  test("returns malformed result on invalid JSON, invalid envelope, or invalid event payload", () => {
    expect(parsePaddleWebhook("{not-json", prices)).toEqual({
      kind: "malformed",
      parseReason: "invalid_json",
      eventId: null,
      eventType: null,
    });

    expect(parsePaddleWebhook(JSON.stringify({ hello: "world" }), prices)).toEqual({
      kind: "malformed",
      parseReason: "invalid_envelope",
      eventId: null,
      eventType: null,
    });

    expect(
      parsePaddleWebhook(
        JSON.stringify({ event_id: "evt_partial", event_type: "transaction.completed" }),
        prices,
      ),
    ).toEqual({
      kind: "malformed",
      parseReason: "invalid_envelope",
      eventId: "evt_partial",
      eventType: "transaction.completed",
    });

    expect(
      parsePaddleWebhook(
        JSON.stringify({
          event_id: "evt_bad_tx",
          event_type: "transaction.completed",
          occurred_at: "2026-06-01T10:00:00.000Z",
          data: { id: "txn_missing_items" },
        }),
        prices,
      ),
    ).toEqual({
      kind: "malformed",
      parseReason: "invalid_payload",
      eventId: "evt_bad_tx",
      eventType: "transaction.completed",
    });
  });
});

/** `toMatchObject` in Bun 1.4.5 takes any two dates for equal, so dates are compared as text. */
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

function mustParse(payload: unknown): ParsedPaddleWebhook {
  const parsed = parsePaddleWebhook(JSON.stringify(payload), prices);
  if (parsed.kind === "malformed") {
    throw new Error(`Expected valid webhook fixture, got malformed (${parsed.parseReason})`);
  }
  return parsed;
}

const passEvent = (
  eventId: string,
  transactionId: string,
  occurredAt: Date,
  learnerId = "learner-1",
) =>
  mustParse({
    event_id: eventId,
    event_type: "transaction.completed",
    occurred_at: occurredAt.toISOString(),
    data: {
      id: transactionId,
      customer_id: "ctm_1",
      subscription_id: null,
      custom_data: {
        learnerId,
        art16mConsentedAt: occurredAt.toISOString(),
        legalTextDate: "6 Dec 2026",
      },
      items: [{ price: { id: prices.pass90d } }],
    },
  });

const subActivatedEvent = (
  eventId: string,
  subscriptionId: string,
  occurredAt: Date,
  periodEndsAt: Date,
  learnerId = "learner-1",
) =>
  mustParse({
    event_id: eventId,
    event_type: "subscription.activated",
    occurred_at: occurredAt.toISOString(),
    data: {
      id: subscriptionId,
      customer_id: "ctm_1",
      status: "active",
      updated_at: occurredAt.toISOString(),
      current_billing_period: {
        starts_at: occurredAt.toISOString(),
        ends_at: periodEndsAt.toISOString(),
      },
      custom_data: { learnerId },
    },
  });

const subCanceledEvent = (
  eventId: string,
  subscriptionId: string,
  occurredAt: Date,
  learnerId = "learner-1",
) =>
  mustParse({
    event_id: eventId,
    event_type: "subscription.canceled",
    occurred_at: occurredAt.toISOString(),
    data: {
      id: subscriptionId,
      customer_id: "ctm_1",
      status: "canceled",
      updated_at: occurredAt.toISOString(),
      current_billing_period: null,
      custom_data: { learnerId },
    },
  });

describe("memoryEntitlementStore webhook ingestion", () => {
  test("deduplicates by event_id and by transaction_id, and applies out-of-order Thailand Pass grants without dropping paid days", async () => {
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1"]) });

    const passB = await store.ingestPaddleWebhook(passEvent("evt_b", "txn_b", day(11)), day(11));
    expect(plain(passB)).toMatchObject({
      result: "applied",
      learnerId: "learner-1",
      previousEntitlement: "free",
      newEntitlement: "thailand_pass",
      newExpiresAt: day(101).toISOString(),
      entitlementChanged: true,
      concurrentAnomaly: false,
      hasArt16mConsent: true,
    });

    const passA = await store.ingestPaddleWebhook(passEvent("evt_a", "txn_a", day(10)), day(11));
    expect(plain(passA)).toMatchObject({
      result: "applied",
      learnerId: "learner-1",
      previousEntitlement: "thailand_pass",
      newEntitlement: "thailand_pass",
      previousExpiresAt: day(101).toISOString(),
      newExpiresAt: day(191).toISOString(),
      entitlementChanged: true,
      concurrentAnomaly: false,
    });

    const dupEventA = await store.ingestPaddleWebhook(
      passEvent("evt_a", "txn_a", day(10)),
      day(11),
    );
    expect(dupEventA).toEqual({
      result: "duplicate",
      duplicateReason: "duplicate_event_id",
      entitlementChanged: false,
    });

    const dupTxnB = await store.ingestPaddleWebhook(
      passEvent("evt_b_retry", "txn_b", day(11)),
      day(11),
    );
    expect(dupTxnB).toEqual({
      result: "duplicate",
      duplicateReason: "duplicate_transaction_id",
      entitlementChanged: false,
    });

    const dupTxnA = await store.ingestPaddleWebhook(
      passEvent("evt_a_retry", "txn_a", day(10)),
      day(11),
    );
    expect(dupTxnA).toEqual({
      result: "duplicate",
      duplicateReason: "duplicate_transaction_id",
      entitlementChanged: false,
    });

    const stored = await store.getByLearnerId("learner-1");
    expect(stored?.expiresAt).toEqual(day(191));
    expect(stored?.lastEventOccurredAt).toEqual(day(11));
    expect(stored?.legalTextDate).toBe("6 Dec 2026");
  });

  test("resolves out-of-order Thailand Pass refund after a newer event and deduplicates repeated refunds", async () => {
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1"]) });
    await store.ingestPaddleWebhook(passEvent("evt_1", "txn_1", day(0)), day(0));
    await store.ingestPaddleWebhook(passEvent("evt_2", "txn_2", day(5)), day(5));

    const refund1 = mustParse({
      event_id: "evt_ref_1",
      event_type: "adjustment.updated",
      occurred_at: day(2).toISOString(),
      data: {
        id: "adj_1",
        transaction_id: "txn_2",
        action: "refund",
        status: "approved",
      },
    });
    const refund2 = mustParse({
      event_id: "evt_ref_2",
      event_type: "adjustment.updated",
      occurred_at: day(2).toISOString(),
      data: {
        id: "adj_1",
        transaction_id: "txn_2",
        action: "refund",
        status: "approved",
      },
    });

    const applied = await store.ingestPaddleWebhook(refund1, day(5));
    expect(plain(applied)).toMatchObject({
      result: "applied",
      learnerId: "learner-1",
      newEntitlement: "thailand_pass",
      newExpiresAt: day(90).toISOString(),
    });

    const duplicateRefund = await store.ingestPaddleWebhook(refund2, day(5));
    expect(duplicateRefund).toEqual({
      result: "duplicate",
      duplicateReason: "duplicate_refund_transaction_id",
      entitlementChanged: false,
    });

    const stored = await store.getByLearnerId("learner-1");
    expect(stored?.expiresAt).toEqual(day(90));
    expect(stored?.lastEventOccurredAt).toEqual(day(5));
  });

  test("ignores stale out-of-order subscription.activated arriving after a newer subscription.canceled", async () => {
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1"]) });

    await store.ingestPaddleWebhook(
      subActivatedEvent("evt_sub_1", "sub_1", day(5), day(35)),
      day(5),
    );
    await store.ingestPaddleWebhook(subCanceledEvent("evt_sub_cancel", "sub_1", day(10)), day(10));

    const staleSub = await store.ingestPaddleWebhook(
      subActivatedEvent("evt_sub_old", "sub_1", day(6), day(36)),
      day(10),
    );
    expect(staleSub).toEqual({
      result: "ignored",
      ignoreReason: "stale_webhook",
      rejectionReason: null,
      webhookAnomaly: false,
      entitlementChanged: false,
    });

    const stored = await store.getByLearnerId("learner-1");
    expect(stored?.subscriptionActive).toBe(false);
    expect(stored?.expiresAt).toEqual(day(35));
    expect(stored?.lastEventOccurredAt).toEqual(day(10));
  });

  test("records unknown learner event_id as an anomaly without mutating entitlements", async () => {
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1"]) });

    const res = await store.ingestPaddleWebhook(
      passEvent("evt_unknown", "txn_unknown", day(0), "learner-missing"),
      day(0),
    );

    expect(res).toEqual({
      result: "ignored",
      ignoreReason: null,
      rejectionReason: "unknown_learner",
      webhookAnomaly: true,
      entitlementChanged: false,
    });

    const retry = await store.ingestPaddleWebhook(
      passEvent("evt_unknown", "txn_unknown", day(0), "learner-missing"),
      day(0),
    );
    expect(retry).toEqual({
      result: "duplicate",
      duplicateReason: "duplicate_event_id",
      entitlementChanged: false,
    });
  });
});
