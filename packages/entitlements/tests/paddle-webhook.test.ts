import { describe, expect, test } from "vitest";
import {
  memoryEntitlementStore,
  MS_PER_DAY,
  PaddleWebhookParseError,
  parsePaddleWebhook,
  signPaddleWebhook,
  verifyPaddleSignature,
  type PaddlePriceIds,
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

  test("throws PaddleWebhookParseError on invalid JSON or malformed envelope", () => {
    expect(() => parsePaddleWebhook("{not-json", prices)).toThrow(PaddleWebhookParseError);
    expect(() => parsePaddleWebhook(JSON.stringify({ hello: "world" }), prices)).toThrow(
      PaddleWebhookParseError,
    );
  });
});

const passEvent = (
  eventId: string,
  transactionId: string,
  occurredAt: Date,
  learnerId = "learner-1",
) =>
  parsePaddleWebhook(
    JSON.stringify({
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
    }),
    prices,
  );

describe("memoryEntitlementStore webhook ingestion", () => {
  test("deduplicates by event_id and by transaction_id, and ignores stale occurred_at events", async () => {
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1"]) });

    const first = await store.ingestPaddleWebhook(passEvent("evt_1", "txn_1", day(10)), day(10));
    expect(first).toMatchObject({
      result: "applied",
      learnerId: "learner-1",
      previousEntitlement: "free",
      newEntitlement: "thailand_pass",
      newExpiresAt: day(100),
      entitlementChanged: true,
      concurrentAnomaly: false,
      hasArt16mConsent: true,
    });

    const dupEvent = await store.ingestPaddleWebhook(passEvent("evt_1", "txn_1", day(10)), day(10));
    expect(dupEvent).toEqual({
      result: "duplicate",
      duplicateReason: "duplicate_event_id",
      entitlementChanged: false,
    });

    const dupTxn = await store.ingestPaddleWebhook(passEvent("evt_2", "txn_1", day(10)), day(10));
    expect(dupTxn).toEqual({
      result: "duplicate",
      duplicateReason: "duplicate_transaction_id",
      entitlementChanged: false,
    });

    const stale = await store.ingestPaddleWebhook(passEvent("evt_3", "txn_2", day(5)), day(10));
    expect(stale).toEqual({
      result: "ignored",
      ignoreReason: "stale_webhook",
      rejectionReason: null,
      webhookAnomaly: false,
      entitlementChanged: false,
    });

    const stored = await store.getByLearnerId("learner-1");
    expect(stored?.expiresAt).toEqual(day(100));
    expect(stored?.art16mConsentedAt).toEqual(day(10));
    expect(stored?.legalTextDate).toBe("6 Dec 2026");
  });

  test("resolves Thailand Pass refund learner via original transaction_id and deduplicates repeated refunds", async () => {
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1"]) });
    await store.ingestPaddleWebhook(passEvent("evt_1", "txn_1", day(0)), day(0));
    await store.ingestPaddleWebhook(passEvent("evt_2", "txn_2", day(1)), day(1));

    const refund1 = parsePaddleWebhook(
      JSON.stringify({
        event_id: "evt_ref_1",
        event_type: "adjustment.updated",
        occurred_at: day(2).toISOString(),
        data: {
          id: "adj_1",
          transaction_id: "txn_2",
          action: "refund",
          status: "approved",
        },
      }),
      prices,
    );
    const refund2 = parsePaddleWebhook(
      JSON.stringify({
        event_id: "evt_ref_2",
        event_type: "adjustment.updated",
        occurred_at: day(2).toISOString(),
        data: {
          id: "adj_1",
          transaction_id: "txn_2",
          action: "refund",
          status: "approved",
        },
      }),
      prices,
    );

    const applied = await store.ingestPaddleWebhook(refund1, day(2));
    expect(applied).toMatchObject({
      result: "applied",
      learnerId: "learner-1",
      newEntitlement: "thailand_pass",
      newExpiresAt: day(90),
    });

    const duplicateRefund = await store.ingestPaddleWebhook(refund2, day(2));
    expect(duplicateRefund).toEqual({
      result: "duplicate",
      duplicateReason: "duplicate_refund_transaction_id",
      entitlementChanged: false,
    });

    const stored = await store.getByLearnerId("learner-1");
    expect(stored?.expiresAt).toEqual(day(90));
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
