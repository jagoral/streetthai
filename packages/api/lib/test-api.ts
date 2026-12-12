import { createWideEventLogger } from "@streetthai/logging";
import { createApi, type ApiAdapters } from "./create-api.ts";

/**
 * Builds the API with deterministic fakes for every adapter (a fixed clock, a logger that discards
 * its events), replaced by any `overrides`. Drive it with `app.handle(new Request(...))`.
 */
export function createTestApi(overrides: Partial<ApiAdapters> = {}) {
  const now = overrides.now ?? (() => new Date(testEpoch));
  return createApi({
    now,
    logger: overrides.logger ?? createWideEventLogger({ now, write: () => {} }),
  });
}

const testEpoch = "2026-01-01T00:00:00.000Z";
