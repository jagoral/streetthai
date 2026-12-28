import {
  entitlementStatuses,
  offlineEntitlementCacheSchema,
  type OfflineEntitlementCache,
} from "@streetthai/entitlements/client";
import { readPassDetails, type PassDetails, type PassDetailsDocument } from "./pass-details.ts";
import type { MigrationStrategies, RxJsonSchema } from "rxdb";
import * as z from "zod/mini";

/** Primary key of the single on-device Entitlement cache document. */
export const ENTITLEMENT_CACHE_ID = "default" as const;

/** Zod schema for the single-document RxDB Entitlement cache record. */
export const entitlementCacheSchema = z.extend(offlineEntitlementCacheSchema, {
  id: z.literal(ENTITLEMENT_CACHE_ID),
});

/** Validated Entitlement cache document stored in RxDB. */
export type EntitlementCacheDocument = z.infer<typeof entitlementCacheSchema>;

export const entitlementCacheRxSchema: RxJsonSchema<EntitlementCacheDocument> = {
  version: 1,
  primaryKey: "id",
  type: "object",
  properties: {
    id: {
      type: "string",
      maxLength: 64,
    },
    status: {
      type: "string",
      enum: [...entitlementStatuses],
    },
    expiresAt: {
      type: ["string", "null"],
    },
    passEndedAt: {
      type: ["string", "null"],
    },
    checkedAt: {
      type: "string",
    },
    highWaterAt: {
      type: "string",
    },
  },
  required: ["id", "status", "expiresAt", "passEndedAt", "checkedAt", "highWaterAt"],
  additionalProperties: false,
};

/** Upgrades a document a phone saved before the cache kept the end of the last Thailand Pass. */
export const entitlementCacheMigrations: MigrationStrategies<EntitlementCacheDocument> = {
  1: (document) => ({ ...document, passEndedAt: null }),
};

/**
 * Decodes an RxDB Entitlement cache document into domain `Date` fields. Without its details, as after a write of an
 * older version of the app in another tab, it says what that version would say.
 */
export function toOfflineEntitlementCache(
  doc: EntitlementCacheDocument,
  details?: PassDetailsDocument,
): OfflineEntitlementCache {
  return {
    status: doc.status,
    expiresAt: doc.expiresAt === null ? null : new Date(doc.expiresAt),
    passEndedAt: doc.passEndedAt === null ? null : new Date(doc.passEndedAt),
    checkedAt: new Date(doc.checkedAt),
    highWaterAt: new Date(doc.highWaterAt),
    ...readPassDetails(details),
  };
}

/** Encodes domain `OfflineEntitlementCache` into an RxDB Entitlement cache document. */
export function toEntitlementCacheDocument(
  cache: Omit<OfflineEntitlementCache, keyof PassDetails>,
): EntitlementCacheDocument {
  return {
    id: ENTITLEMENT_CACHE_ID,
    status: cache.status,
    expiresAt: cache.expiresAt === null ? null : cache.expiresAt.toISOString(),
    passEndedAt: cache.passEndedAt === null ? null : cache.passEndedAt.toISOString(),
    checkedAt: cache.checkedAt.toISOString(),
    highWaterAt: cache.highWaterAt.toISOString(),
  };
}
