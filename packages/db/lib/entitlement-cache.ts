import {
  entitlementStatuses,
  offlineEntitlementCacheSchema,
  type OfflineEntitlementCache,
} from "@streetthai/entitlements/client";
import type { RxJsonSchema } from "rxdb";
import { z } from "zod";

/** Primary key of the single on-device Entitlement cache document. */
export const ENTITLEMENT_CACHE_ID = "default" as const;

/** Zod schema for the single-document RxDB Entitlement cache record. */
export const entitlementCacheSchema = offlineEntitlementCacheSchema.extend({
  id: z.literal(ENTITLEMENT_CACHE_ID),
});

/** Validated Entitlement cache document stored in RxDB. */
export type EntitlementCacheDocument = z.infer<typeof entitlementCacheSchema>;

export const entitlementCacheRxSchema: RxJsonSchema<EntitlementCacheDocument> = {
  version: 0,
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
    checkedAt: {
      type: "string",
    },
    highWaterAt: {
      type: "string",
    },
  },
  required: ["id", "status", "expiresAt", "checkedAt", "highWaterAt"],
  additionalProperties: false,
};

/** Decodes an RxDB Entitlement cache document into domain `Date` fields. */
export function toOfflineEntitlementCache(doc: EntitlementCacheDocument): OfflineEntitlementCache {
  return {
    status: doc.status,
    expiresAt: doc.expiresAt === null ? null : new Date(doc.expiresAt),
    checkedAt: new Date(doc.checkedAt),
    highWaterAt: new Date(doc.highWaterAt),
  };
}

/** Encodes domain `OfflineEntitlementCache` into an RxDB Entitlement cache document. */
export function toEntitlementCacheDocument(
  cache: OfflineEntitlementCache,
): EntitlementCacheDocument {
  return {
    id: ENTITLEMENT_CACHE_ID,
    status: cache.status,
    expiresAt: cache.expiresAt === null ? null : cache.expiresAt.toISOString(),
    checkedAt: cache.checkedAt.toISOString(),
    highWaterAt: cache.highWaterAt.toISOString(),
  };
}
