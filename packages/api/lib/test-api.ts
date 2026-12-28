import { memoryEntitlementStore } from "@streetthai/entitlements";
import { createWideEventLogger } from "@streetthai/logging";
import { memoryAuthDatabase, type AuthAdapters, type MemoryAuthStore } from "./auth.ts";
import { createApi, type ApiAdapters } from "./create-api.ts";
import type { PaddleAdapters } from "./paddle-webhook.ts";
import { memoryProgressStore } from "./progress-store.ts";

/**
 * Adapters `createTestApi` accepts: any top-level adapter, and any part of `auth` or `paddle`.
 */
export type TestApiOverrides = Partial<Omit<ApiAdapters, "auth" | "paddle" | "pass">> & {
  pass?: Partial<ApiAdapters["pass"]>;
  auth?: Partial<AuthAdapters>;
  paddle?: Partial<PaddleAdapters>;
};

/**
 * Builds the API with deterministic fakes for every adapter (a fixed clock, sequential IDs, a
 * logger that discards its events, real Better Auth on a fresh memory database, an email sender
 * that drops every email, in-memory Entitlement and progress stores linked to the auth users, and
 * sandbox Paddle defaults), replaced by any `overrides`. Drive it with `app.handle(new Request(...))`.
 */
export function createTestApi(overrides: TestApiOverrides = {}) {
  const now = overrides.now ?? (() => new Date(testEpoch));
  let lastId = 0;
  const authStore: MemoryAuthStore = { user: [], session: [], account: [], verification: [] };
  const learnerExists = (learnerId: string) => authStore.user.some((u) => u.id === learnerId);
  const authDatabase = overrides.auth?.database ?? memoryAuthDatabase(authStore);

  return createApi({
    now,
    generateId:
      overrides.generateId ??
      (() => {
        lastId += 1;
        return `test-id-${lastId}`;
      }),
    logger: overrides.logger ?? createWideEventLogger({ now, write: () => {} }),
    auth: {
      database: authDatabase,
      emailSender: { send: async () => {} },
      emailFrom: "StreetThai <sign-in@streetthai.test>",
      secret: "streetthai-test-secret-not-for-production-use",
      baseURL: "http://localhost",
      ...overrides.auth,
    },
    entitlements: overrides.entitlements ?? memoryEntitlementStore({ learnerExists }),
    progress: overrides.progress ?? memoryProgressStore({ learnerExists }),
    pass: {
      isOffered: false,
      paddle: {
        createCheckout: async () => "txn_checkout",
        createCardChange: async () => "txn_card",
      },
      keeper: null,
      ...overrides.pass,
    },
    paddle: {
      webhookSecret: testPaddleWebhookSecret,
      checkoutConfig: {
        environment: "sandbox",
        clientToken: "test_client_token",
        prices: {
          pass90d: "pri_pass_90d",
          monthly: "pri_monthly",
          annual: "pri_annual",
        },
      },
      ...overrides.paddle,
    },
  });
}

const testEpoch = "2026-01-01T00:00:00.000Z";
const testPaddleWebhookSecret = "pdl_ntfset_test_secret";
