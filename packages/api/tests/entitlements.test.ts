import {
  entitlementSnapshotSchema,
  memoryEntitlementStore,
  MS_PER_DAY,
  signPaddleWebhook,
  type EntitlementStore,
} from "@streetthai/entitlements";
import { createWideEventLogger } from "@streetthai/logging";
import { describe, expect, test } from "vitest";
import { apiErrorBodySchema, createTestApi, type OutgoingEmail } from "../index.ts";

const fixedNow = new Date("2026-06-01T12:00:00.000Z");
const webhookSecret = "pdl_ntfset_test_secret_api";

const day = (n: number) => new Date(fixedNow.getTime() + n * MS_PER_DAY);

const recordingLogger = (clock: () => Date = () => fixedNow) => {
  const lines: string[] = [];
  const logger = createWideEventLogger({ now: clock, write: (line) => lines.push(line) });
  return { logger, events: () => lines.map((line) => JSON.parse(line)) };
};

const postJson = (path: string, body: unknown) =>
  new Request(`http://localhost/api/v1${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const sentCode = (email: OutgoingEmail | undefined) => email?.text.match(/\b(\d{6})\b/)?.[1] ?? "";

async function signInLearner(app: ReturnType<typeof createTestApi>, sent: OutgoingEmail[]) {
  await app.handle(
    postJson("/auth/email-otp/send-verification-otp", {
      email: "learner@example.com",
      type: "sign-in",
    }),
  );
  const signIn = await app.handle(
    postJson("/auth/sign-in/email-otp", {
      email: "learner@example.com",
      otp: sentCode(sent.at(-1)),
    }),
  );
  const token = signIn.headers.get("set-auth-token") ?? "";
  const me = await app.handle(
    new Request("http://localhost/api/v1/learner/me", {
      headers: { authorization: `Bearer ${token}` },
    }),
  );
  const body = await me.json();
  return { token, learnerId: String(body.learnerId) };
}

interface SignedWebhookOptions {
  now?: Date;
  secret?: string;
  headerOverride?: string | null;
}

const signedWebhookRequest = (payload: unknown, options: SignedWebhookOptions = {}) => {
  const rawBody = typeof payload === "string" ? payload : JSON.stringify(payload);
  const ts = Math.floor((options.now ?? fixedNow).getTime() / 1000);
  const signature =
    options.headerOverride !== undefined
      ? options.headerOverride
      : signPaddleWebhook({
          rawBody,
          secret: options.secret ?? webhookSecret,
          timestampSeconds: ts,
        });
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (signature !== null) headers["paddle-signature"] = signature;
  return new Request("http://localhost/api/v1/webhooks/paddle", {
    method: "POST",
    headers,
    body: rawBody,
  });
};

describe("GET /api/v1/checkout/config", () => {
  test("returns runtime public Paddle environment, client token, and price IDs without secrets", async () => {
    const app = createTestApi({
      paddle: {
        webhookSecret: "pdl_ntfset_super_secret",
        checkoutConfig: {
          environment: "sandbox",
          clientToken: "test_client_123",
          prices: {
            pass90d: "pri_pass_1",
            monthly: "pri_mo_2",
            annual: "pri_yr_3",
          },
        },
      },
    });

    const response = await app.handle(new Request("http://localhost/api/v1/checkout/config"));
    const text = await response.text();

    expect(response.status).toBe(200);
    expect(JSON.parse(text)).toEqual({
      environment: "sandbox",
      clientToken: "test_client_123",
      prices: {
        pass90d: "pri_pass_1",
        monthly: "pri_mo_2",
        annual: "pri_yr_3",
      },
      isMonthlyPassOffered: false,
    });
    expect(text).not.toContain("pdl_ntfset_super_secret");
  });
});

describe("GET /api/v1/learner/entitlement", () => {
  test("rejects unauthenticated requests with 401 in the error shape", async () => {
    const response = await createTestApi().handle(
      new Request("http://localhost/api/v1/learner/entitlement"),
    );

    expect(response.status).toBe(401);
    expect(apiErrorBodySchema.parse(await response.json()).error.code).toBe("unauthorized");
  });

  test("returns free snapshot for a signed-in learner before any purchase", async () => {
    const sent: OutgoingEmail[] = [];
    const app = createTestApi({
      now: () => fixedNow,
      auth: {
        emailSender: {
          send: async (email) => {
            sent.push(email);
          },
        },
      },
    });
    const { token } = await signInLearner(app, sent);

    const response = await app.handle(
      new Request("http://localhost/api/v1/learner/entitlement", {
        headers: { authorization: `Bearer ${token}` },
      }),
    );

    expect(response.status).toBe(200);
    expect(entitlementSnapshotSchema.parse(await response.json())).toEqual({
      status: "free",
      expiresAt: null,
      passEndedAt: null,
      checkedAt: fixedNow.toISOString(),
      subscriptionActive: false,
      offlineAllowanceDays: 7,
      pass: null,
      freeDays: 7,
    });
  });
});

describe("POST /api/v1/webhooks/paddle", () => {
  test("returns 401 and logs bad_signature when HMAC verification fails", async () => {
    const { logger, events } = recordingLogger();
    const app = createTestApi({
      now: () => fixedNow,
      logger,
      paddle: { webhookSecret },
    });

    const response = await app.handle(
      signedWebhookRequest(
        {
          event_id: "evt_bad_sig",
          event_type: "transaction.completed",
          occurred_at: fixedNow.toISOString(),
          data: {},
        },
        { secret: "wrong_secret" },
      ),
    );

    expect(response.status).toBe(401);
    expect(apiErrorBodySchema.parse(await response.json()).error.code).toBe("unauthorized");
    expect(events()).toEqual([
      expect.objectContaining({
        op: "webhook.paddle",
        route: "/api/v1/webhooks/paddle",
        status: 401,
        rejectionReason: "bad_signature",
        error: true,
        errorCode: "unauthorized",
      }),
    ]);
  });

  test("grants Thailand Pass on signed webhook, updates GET /learner/entitlement, and deduplicates retries", async () => {
    let currentNow = fixedNow;
    const { logger, events } = recordingLogger(() => currentNow);
    const sent: OutgoingEmail[] = [];
    const app = createTestApi({
      now: () => currentNow,
      logger,
      auth: {
        emailSender: {
          send: async (email) => {
            sent.push(email);
          },
        },
      },
      paddle: {
        webhookSecret,
        checkoutConfig: {
          environment: "sandbox",
          clientToken: "test_token",
          prices: { pass90d: "pri_pass", monthly: "pri_mo", annual: "pri_yr" },
        },
      },
    });
    const { token, learnerId } = await signInLearner(app, sent);

    const payload = {
      event_id: "evt_pass_1",
      event_type: "transaction.completed",
      occurred_at: fixedNow.toISOString(),
      data: {
        id: "txn_pass_1",
        customer_id: "ctm_1",
        subscription_id: null,
        custom_data: {
          learnerId,
          art16mConsentedAt: fixedNow.toISOString(),
          legalTextDate: "6 Dec 2026",
        },
        items: [{ price: { id: "pri_pass" } }],
      },
    };

    const first = await app.handle(signedWebhookRequest(payload));
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ received: true, result: "applied" });

    const entitlement = await app.handle(
      new Request("http://localhost/api/v1/learner/entitlement", {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect(entitlement.status).toBe(200);
    expect(await entitlement.json()).toEqual({
      status: "thailand_pass",
      expiresAt: day(90).toISOString(),
      passEndedAt: null,
      checkedAt: fixedNow.toISOString(),
      subscriptionActive: false,
      offlineAllowanceDays: 7,
      pass: null,
      freeDays: 90,
    });

    const retry = await app.handle(signedWebhookRequest(payload));
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual({ received: true, result: "duplicate" });

    const duplicateTxn = await app.handle(
      signedWebhookRequest({ ...payload, event_id: "evt_pass_1_dup_event" }),
    );
    expect(duplicateTxn.status).toBe(200);
    expect(await duplicateTxn.json()).toEqual({ received: true, result: "duplicate" });

    const afterRetries = await app.handle(
      new Request("http://localhost/api/v1/learner/entitlement", {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect((await afterRetries.json()).expiresAt).toBe(day(90).toISOString());

    const webhookEvents = events().filter((e) => e.op === "webhook.paddle");
    expect(webhookEvents[0]).toMatchObject({
      op: "webhook.paddle",
      webhookEventId: "evt_pass_1",
      eventType: "transaction.completed",
      learnerId,
      result: "applied",
      entitlementChanged: true,
      previousEntitlement: "free",
      newEntitlement: "thailand_pass",
      concurrentAnomaly: false,
      webhookAnomaly: false,
      hasArt16mConsent: true,
    });
    expect(webhookEvents[1]).toMatchObject({
      webhookEventId: "evt_pass_1",
      result: "duplicate",
      duplicateReason: "duplicate_event_id",
      entitlementChanged: false,
    });
    expect(webhookEvents[2]).toMatchObject({
      webhookEventId: "evt_pass_1_dup_event",
      result: "duplicate",
      duplicateReason: "duplicate_transaction_id",
      entitlementChanged: false,
    });

    currentNow = day(90);
    const expired = await app.handle(
      new Request("http://localhost/api/v1/learner/entitlement", {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect(await expired.json()).toMatchObject({
      status: "free",
      expiresAt: null,
      passEndedAt: day(90).toISOString(),
    });
  });

  test("returns 200 and emits wide-event anomaly on unknown learnerId or irrelevant event", async () => {
    const { logger, events } = recordingLogger();
    const app = createTestApi({
      now: () => fixedNow,
      logger,
      paddle: {
        webhookSecret,
        checkoutConfig: {
          environment: "sandbox",
          clientToken: "test_token",
          prices: { pass90d: "pri_pass", monthly: "pri_mo", annual: "pri_yr" },
        },
      },
    });

    const unknownLearner = await app.handle(
      signedWebhookRequest({
        event_id: "evt_unknown_learner",
        event_type: "transaction.completed",
        occurred_at: fixedNow.toISOString(),
        data: {
          id: "txn_u1",
          subscription_id: null,
          custom_data: { learnerId: "missing-learner-99" },
          items: [{ price: { id: "pri_pass" } }],
        },
      }),
    );
    expect(unknownLearner.status).toBe(200);
    expect(await unknownLearner.json()).toEqual({ received: true, result: "ignored" });

    const irrelevant = await app.handle(
      signedWebhookRequest({
        event_id: "evt_irrelevant",
        event_type: "customer.created",
        occurred_at: fixedNow.toISOString(),
        data: { id: "ctm_99" },
      }),
    );
    expect(irrelevant.status).toBe(200);
    expect(await irrelevant.json()).toEqual({ received: true, result: "ignored" });

    expect(events()).toEqual([
      expect.objectContaining({
        webhookEventId: "evt_unknown_learner",
        result: "ignored",
        rejectionReason: "unknown_learner",
        webhookAnomaly: true,
        status: 200,
      }),
      expect.objectContaining({
        webhookEventId: "evt_irrelevant",
        eventType: "customer.created",
        result: "ignored",
        ignoreReason: "irrelevant_event",
        webhookAnomaly: true,
        status: 200,
      }),
    ]);
  });

  test("the monthly Pass takes over a 90-day Pass that still runs, with its days as free days", async () => {
    const { logger, events } = recordingLogger();
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1"]) });
    const app = createTestApi({
      now: () => fixedNow,
      logger,
      entitlements: store,
      paddle: {
        webhookSecret,
        checkoutConfig: {
          environment: "sandbox",
          clientToken: "test_token",
          prices: { pass90d: "pri_pass", monthly: "pri_mo", annual: "pri_yr" },
        },
      },
    });

    await app.handle(
      signedWebhookRequest({
        event_id: "evt_p1",
        event_type: "transaction.completed",
        occurred_at: fixedNow.toISOString(),
        data: {
          id: "txn_p1",
          subscription_id: null,
          custom_data: { learnerId: "learner-1" },
          items: [{ price: { id: "pri_pass" } }],
        },
      }),
    );

    const renewal = await app.handle(
      signedWebhookRequest({
        event_id: "evt_sub_renew",
        event_type: "subscription.trialing",
        occurred_at: new Date(fixedNow.getTime() + 1000).toISOString(),
        data: {
          id: "sub_1",
          status: "trialing",
          updated_at: new Date(fixedNow.getTime() + 1000).toISOString(),
          current_billing_period: {
            starts_at: fixedNow.toISOString(),
            ends_at: day(90).toISOString(),
          },
          custom_data: { learnerId: "learner-1" },
        },
      }),
    );

    expect(renewal.status).toBe(200);
    const stored = await store.getByLearnerId("learner-1");
    expect(stored?.status).toBe("subscription");
    expect(stored?.expiresAt).toEqual(day(90));
    expect(events().at(-1)).toMatchObject({
      op: "webhook.paddle",
      webhookEventId: "evt_sub_renew",
      result: "applied",
      previousEntitlement: "thailand_pass",
      newEntitlement: "subscription",
      newExpiresAt: day(90).toISOString(),
      concurrentAnomaly: false,
      webhookAnomaly: false,
    });
  });

  test("emits concurrentAnomaly and webhookAnomaly when an anomaly-only pass grant leaves longer subscription expiry unchanged", async () => {
    const { logger, events } = recordingLogger();
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1"]) });
    const app = createTestApi({
      now: () => fixedNow,
      logger,
      entitlements: store,
      paddle: {
        webhookSecret,
        checkoutConfig: {
          environment: "sandbox",
          clientToken: "test_token",
          prices: { pass90d: "pri_pass", monthly: "pri_mo", annual: "pri_yr" },
        },
      },
    });

    await app.handle(
      signedWebhookRequest({
        event_id: "evt_annual_1",
        event_type: "subscription.activated",
        occurred_at: fixedNow.toISOString(),
        data: {
          id: "sub_annual",
          status: "active",
          updated_at: fixedNow.toISOString(),
          current_billing_period: {
            starts_at: fixedNow.toISOString(),
            ends_at: day(365).toISOString(),
          },
          custom_data: { learnerId: "learner-1" },
        },
      }),
    );

    const passGrant = await app.handle(
      signedWebhookRequest({
        event_id: "evt_pass_over_annual",
        event_type: "transaction.completed",
        occurred_at: new Date(fixedNow.getTime() + 1000).toISOString(),
        data: {
          id: "txn_pass_over_annual",
          subscription_id: null,
          custom_data: { learnerId: "learner-1" },
          items: [{ price: { id: "pri_pass" } }],
        },
      }),
    );

    expect(passGrant.status).toBe(200);
    expect(await passGrant.json()).toEqual({ received: true, result: "applied" });
    const stored = await store.getByLearnerId("learner-1");
    expect(stored?.status).toBe("subscription");
    expect(stored?.expiresAt).toEqual(day(365));
    expect(events().at(-1)).toMatchObject({
      op: "webhook.paddle",
      webhookEventId: "evt_pass_over_annual",
      result: "applied",
      entitlementChanged: false,
      previousEntitlement: "subscription",
      newEntitlement: "subscription",
      previousExpiresAt: day(365).toISOString(),
      newExpiresAt: day(365).toISOString(),
      concurrentAnomaly: true,
      webhookAnomaly: true,
    });
  });

  test("returns 500 internal error so Paddle retries when the database store fails", async () => {
    const { logger, events } = recordingLogger();
    const failingStore: EntitlementStore = {
      ...memoryEntitlementStore(),
      ingestPaddleWebhook: async () => {
        throw new TypeError("connection refused to neon.tech");
      },
    };
    const app = createTestApi({
      now: () => fixedNow,
      logger,
      entitlements: failingStore,
      paddle: {
        webhookSecret,
        checkoutConfig: {
          environment: "sandbox",
          clientToken: "test_token",
          prices: { pass90d: "pri_pass", monthly: "pri_mo", annual: "pri_yr" },
        },
      },
    });

    const response = await app.handle(
      signedWebhookRequest({
        event_id: "evt_db_down",
        event_type: "customer.created",
        occurred_at: fixedNow.toISOString(),
        data: { id: "ctm_1" },
      }),
    );

    expect(response.status).toBe(500);
    const body = apiErrorBodySchema.parse(await response.json());
    expect(body.error.code).toBe("internal");
    expect(body.error.message).not.toContain("neon.tech");
    expect(events()).toEqual([
      expect.objectContaining({
        webhookEventId: "evt_db_down",
        eventType: "customer.created",
        status: 500,
        error: true,
        errorCode: "internal",
        causeName: "TypeError",
      }),
    ]);
  });

  test("returns 200 and logs a wide-event anomaly on validly signed invalid JSON or malformed payloads", async () => {
    const { logger, events } = recordingLogger();
    const app = createTestApi({
      now: () => fixedNow,
      logger,
      paddle: { webhookSecret },
    });

    const badJson = await app.handle(signedWebhookRequest("{not-json"));
    expect(badJson.status).toBe(200);
    expect(await badJson.json()).toEqual({ received: true, result: "ignored" });

    const badEnvelope = await app.handle(signedWebhookRequest({ event_id: "evt_only" }));
    expect(badEnvelope.status).toBe(200);
    expect(await badEnvelope.json()).toEqual({ received: true, result: "ignored" });

    const badPayload = await app.handle(
      signedWebhookRequest({
        event_id: "evt_bad_tx",
        event_type: "transaction.completed",
        occurred_at: fixedNow.toISOString(),
        data: { id: "txn_missing_items" },
      }),
    );
    expect(badPayload.status).toBe(200);
    expect(await badPayload.json()).toEqual({ received: true, result: "ignored" });

    expect(events()).toEqual([
      expect.objectContaining({
        op: "webhook.paddle",
        status: 200,
        result: "ignored",
        ignoreReason: "malformed_payload",
        parseReason: "invalid_json",
        entitlementChanged: false,
        webhookAnomaly: true,
      }),
      expect.objectContaining({
        op: "webhook.paddle",
        status: 200,
        webhookEventId: "evt_only",
        result: "ignored",
        ignoreReason: "malformed_payload",
        parseReason: "invalid_envelope",
        entitlementChanged: false,
        webhookAnomaly: true,
      }),
      expect.objectContaining({
        op: "webhook.paddle",
        status: 200,
        webhookEventId: "evt_bad_tx",
        eventType: "transaction.completed",
        result: "ignored",
        ignoreReason: "malformed_payload",
        parseReason: "invalid_payload",
        entitlementChanged: false,
        webhookAnomaly: true,
      }),
    ]);
  });

  test("applies out-of-order Thailand Pass grants and refunds while still ignoring stale subscription webhooks", async () => {
    const { logger, events } = recordingLogger();
    const store = memoryEntitlementStore({ knownLearnerIds: new Set(["learner-1", "learner-2"]) });
    const app = createTestApi({
      now: () => fixedNow,
      logger,
      entitlements: store,
      paddle: {
        webhookSecret,
        checkoutConfig: {
          environment: "sandbox",
          clientToken: "test_token",
          prices: { pass90d: "pri_pass", monthly: "pri_mo", annual: "pri_yr" },
        },
      },
    });

    const passB = await app.handle(
      signedWebhookRequest({
        event_id: "evt_pass_b",
        event_type: "transaction.completed",
        occurred_at: day(11).toISOString(),
        data: {
          id: "txn_pass_b",
          subscription_id: null,
          custom_data: { learnerId: "learner-1" },
          items: [{ price: { id: "pri_pass" } }],
        },
      }),
    );
    expect(passB.status).toBe(200);
    expect(await passB.json()).toEqual({ received: true, result: "applied" });

    const passA = await app.handle(
      signedWebhookRequest({
        event_id: "evt_pass_a",
        event_type: "transaction.completed",
        occurred_at: day(10).toISOString(),
        data: {
          id: "txn_pass_a",
          subscription_id: null,
          custom_data: { learnerId: "learner-1" },
          items: [{ price: { id: "pri_pass" } }],
        },
      }),
    );
    expect(passA.status).toBe(200);
    expect(await passA.json()).toEqual({ received: true, result: "applied" });
    expect((await store.getByLearnerId("learner-1"))?.expiresAt).toEqual(day(180));

    const replayPassA = await app.handle(
      signedWebhookRequest({
        event_id: "evt_pass_a_dup",
        event_type: "transaction.completed",
        occurred_at: day(10).toISOString(),
        data: {
          id: "txn_pass_a",
          subscription_id: null,
          custom_data: { learnerId: "learner-1" },
          items: [{ price: { id: "pri_pass" } }],
        },
      }),
    );
    expect(replayPassA.status).toBe(200);
    expect(await replayPassA.json()).toEqual({ received: true, result: "duplicate" });
    expect((await store.getByLearnerId("learner-1"))?.expiresAt).toEqual(day(180));

    const olderRefund = await app.handle(
      signedWebhookRequest({
        event_id: "evt_pass_a_refund",
        event_type: "adjustment.updated",
        occurred_at: day(10).toISOString(),
        data: {
          id: "adj_pass_a",
          transaction_id: "txn_pass_a",
          action: "refund",
          status: "approved",
        },
      }),
    );
    expect(olderRefund.status).toBe(200);
    expect(await olderRefund.json()).toEqual({ received: true, result: "applied" });
    expect((await store.getByLearnerId("learner-1"))?.expiresAt).toEqual(day(90));
    expect((await store.getByLearnerId("learner-1"))?.lastEventOccurredAt).toEqual(day(11));

    await app.handle(
      signedWebhookRequest({
        event_id: "evt_sub_active",
        event_type: "subscription.activated",
        occurred_at: day(1).toISOString(),
        data: {
          id: "sub_2",
          status: "active",
          updated_at: day(1).toISOString(),
          current_billing_period: {
            starts_at: day(1).toISOString(),
            ends_at: day(30).toISOString(),
          },
          custom_data: { learnerId: "learner-2" },
        },
      }),
    );
    await app.handle(
      signedWebhookRequest({
        event_id: "evt_sub_canceled",
        event_type: "subscription.canceled",
        occurred_at: day(5).toISOString(),
        data: {
          id: "sub_2",
          status: "canceled",
          updated_at: day(5).toISOString(),
          current_billing_period: null,
          custom_data: { learnerId: "learner-2" },
        },
      }),
    );
    const staleSub = await app.handle(
      signedWebhookRequest({
        event_id: "evt_sub_stale",
        event_type: "subscription.activated",
        occurred_at: day(3).toISOString(),
        data: {
          id: "sub_2",
          status: "active",
          updated_at: day(3).toISOString(),
          current_billing_period: {
            starts_at: day(3).toISOString(),
            ends_at: day(60).toISOString(),
          },
          custom_data: { learnerId: "learner-2" },
        },
      }),
    );

    expect(staleSub.status).toBe(200);
    expect(await staleSub.json()).toEqual({ received: true, result: "ignored" });
    expect((await store.getByLearnerId("learner-2"))?.subscriptionActive).toBe(false);
    expect((await store.getByLearnerId("learner-2"))?.expiresAt).toEqual(day(30));
    expect(events().at(-1)).toMatchObject({
      op: "webhook.paddle",
      webhookEventId: "evt_sub_stale",
      result: "ignored",
      ignoreReason: "stale_webhook",
      webhookAnomaly: false,
    });
  });
});
