import { createWideEventLogger } from "@streetthai/logging";
import { memoryAuthDatabase, type AuthAdapters } from "./auth.ts";
import { createApi, type ApiAdapters } from "./create-api.ts";

/**
 * Adapters `createTestApi` accepts: any top-level adapter, and any part of `auth`.
 */
export type TestApiOverrides = Partial<Omit<ApiAdapters, "auth">> & {
  auth?: Partial<AuthAdapters>;
};

/**
 * Builds the API with deterministic fakes for every adapter (a fixed clock, sequential IDs, a
 * logger that discards its events, real Better Auth on a fresh memory database, an email sender
 * that drops every email), replaced by any `overrides`. Drive it with `app.handle(new Request(...))`.
 */
export function createTestApi(overrides: TestApiOverrides = {}) {
  const now = overrides.now ?? (() => new Date(testEpoch));
  let lastId = 0;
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
      database: memoryAuthDatabase(),
      emailSender: { send: async () => {} },
      emailFrom: "StreetThai <sign-in@streetthai.test>",
      secret: "streetthai-test-secret-not-for-production-use",
      baseURL: "http://localhost",
      ...overrides.auth,
    },
  });
}

const testEpoch = "2026-01-01T00:00:00.000Z";
