import {
  OFFLINE_ALLOWANCE_DAYS,
  passSnapshotSchema,
  type OfflineEntitlementCache,
} from "@streetthai/entitlements/client";
import type { RxJsonSchema } from "rxdb";
import * as z from "zod/mini";

/** What the monthly Thailand Pass adds to the cached Entitlement. */
export type PassDetails = Pick<
  OfflineEntitlementCache,
  "pass" | "freeDays" | "offlineAllowanceDays"
>;

/**
 * The details stand in a collection of their own, because an older version of the app, open in another tab, writes the
 * Entitlement cache without them. The id names the state that they belong to, so they never describe another one.
 */
export const passDetailsSchema = z.object({
  id: z.string(),
  pass: z.nullable(passSnapshotSchema),
  freeDays: z.nullable(z.int().check(z.nonnegative())),
  offlineAllowanceDays: z.int().check(z.nonnegative()),
});

/** Validated details of one state of the Pass, stored in RxDB. */
export type PassDetailsDocument = z.infer<typeof passDetailsSchema>;

export const passDetailsRxSchema: RxJsonSchema<PassDetailsDocument> = {
  version: 0,
  primaryKey: "id",
  type: "object",
  properties: {
    id: { type: "string", maxLength: 100 },
    pass: { type: ["object", "null"] },
    freeDays: { type: ["integer", "null"] },
    offlineAllowanceDays: { type: "integer" },
  },
  required: ["id", "pass", "freeDays", "offlineAllowanceDays"],
  additionalProperties: false,
};

/** The state of the stored Entitlement that some details belong to. */
export interface PassDetailsOwner {
  readonly status: string;
  readonly expiresAt: string | null;
  readonly passEndedAt: string | null;
}

export function passDetailsId({ status, expiresAt, passEndedAt }: PassDetailsOwner): string {
  return [status, expiresAt, passEndedAt].join("|");
}

export function toPassDetailsDocument(
  id: string,
  { pass, freeDays, offlineAllowanceDays }: PassDetails,
): PassDetailsDocument {
  return {
    id,
    pass: pass && { ...pass, endsAt: pass.endsAt?.toISOString() ?? null },
    freeDays,
    offlineAllowanceDays,
  };
}

export function readPassDetails(document: PassDetailsDocument | undefined): PassDetails {
  if (document === undefined) {
    return { pass: null, freeDays: null, offlineAllowanceDays: OFFLINE_ALLOWANCE_DAYS };
  }
  const { pass, freeDays, offlineAllowanceDays } = document;
  return {
    pass: pass && { ...pass, endsAt: pass.endsAt === null ? null : new Date(pass.endsAt) },
    freeDays,
    offlineAllowanceDays,
  };
}
