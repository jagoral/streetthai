import { getRxStorageMemory } from "rxdb/plugins/storage-memory";
import { describe, expect, test } from "vitest";
import {
  createDb,
  ENTITLEMENT_CACHE_ID,
  entitlementCacheSchema,
  LEARNER_SETTINGS_ID,
  learnerSettingsSchema,
  politeParticles,
  type LearnerSettings,
} from "../index.ts";
import manifest from "../package.json" with { type: "json" };

describe("learnerSettingsSchema", () => {
  test("parses valid single-document Learner settings for every canonical polite particle", () => {
    expect(politeParticles).toEqual(["krap", "ka"]);

    for (const politeParticle of politeParticles) {
      const parsed: LearnerSettings = learnerSettingsSchema.parse({
        id: LEARNER_SETTINGS_ID,
        politeParticle,
      });
      expect(parsed).toEqual({
        id: "default",
        politeParticle,
      });
    }
  });

  test("rejects non-singleton document IDs and unknown polite particles", () => {
    expect(
      learnerSettingsSchema.safeParse({
        id: "other-id",
        politeParticle: "krap",
      }).success,
    ).toBe(false);

    expect(
      learnerSettingsSchema.safeParse({
        id: LEARNER_SETTINGS_ID,
        politeParticle: "unknown",
      }).success,
    ).toBe(false);

    expect(
      learnerSettingsSchema.safeParse({
        id: LEARNER_SETTINGS_ID,
      }).success,
    ).toBe(false);
  });
});

describe("createDb contract", () => {
  test("builds an RxDB-backed TanStack DB collection on the caller-provided storage", async () => {
    const db = await createDb({
      storage: getRxStorageMemory(),
      name: "streetthai-contract-test",
    });

    try {
      await db.learnerSettings.preload();
      const writeTx = db.learnerSettings.insert({
        id: LEARNER_SETTINGS_ID,
        politeParticle: "krap",
      });
      await writeTx.when("settled");

      expect(learnerSettingsSchema.parse(db.learnerSettings.get(LEARNER_SETTINGS_ID))).toEqual({
        id: LEARNER_SETTINGS_ID,
        politeParticle: "krap",
      });
    } finally {
      await db.close();
    }
  });

  test("savePoliteParticle creates the Learner settings on first save and updates them after", async () => {
    const db = await createDb({
      storage: getRxStorageMemory(),
      name: "streetthai-save-polite-particle-test",
    });

    try {
      await db.learnerSettings.preload();
      expect(db.politeParticle()).toBeUndefined();

      await db.savePoliteParticle("krap");
      expect(db.politeParticle()).toBe("krap");

      await db.savePoliteParticle("ka");
      expect(db.politeParticle()).toBe("ka");
    } finally {
      await db.close();
    }
  });

  test("concurrent first saves settle on the last choice without a duplicate-key failure", async () => {
    const db = await createDb({
      storage: getRxStorageMemory(),
      name: "streetthai-concurrent-save-test",
    });

    try {
      await db.learnerSettings.preload();

      await Promise.all([
        db.savePoliteParticle("krap"),
        db.savePoliteParticle("ka"),
        db.savePoliteParticle("krap"),
        db.savePoliteParticle("ka"),
      ]);

      expect(db.politeParticle()).toBe("ka");
      expect(db.learnerSettings.size).toBe(1);
    } finally {
      await db.close();
    }
  });

  test("entitlement collection stores monotonic highWaterAt and reconciles immediately to server truth", async () => {
    const db = await createDb({
      storage: getRxStorageMemory(),
      name: "streetthai-entitlement-contract-test",
    });

    try {
      await db.entitlement.preload();
      const day0 = new Date("2026-01-01T00:00:00.000Z");
      const day90 = new Date("2026-04-01T00:00:00.000Z");
      const day100 = new Date("2026-04-11T00:00:00.000Z");

      await db.reconcileEntitlement(
        { status: "thailand_pass", expiresAt: day90, passEndedAt: null, checkedAt: day0 },
        day0,
      );
      expect(entitlementCacheSchema.parse(db.entitlement.get(ENTITLEMENT_CACHE_ID))).toEqual({
        id: ENTITLEMENT_CACHE_ID,
        status: "thailand_pass",
        expiresAt: day90.toISOString(),
        passEndedAt: null,
        checkedAt: day0.toISOString(),
        highWaterAt: day0.toISOString(),
      });

      const afterExpiry = await db.evaluateEntitlement(day100);
      expect(afterExpiry.hasPaidAccess).toBe(false);
      expect(afterExpiry.highWaterAt).toEqual(day100);

      const clockRolledBack = await db.evaluateEntitlement(day0);
      expect(clockRolledBack.hasPaidAccess).toBe(false);
      expect(clockRolledBack.highWaterAt).toEqual(day100);

      const cleared = await db.clearEntitlement(day0);
      expect(cleared.status).toBe("free");
      expect(cleared.highWaterAt).toEqual(day100);
    } finally {
      await db.close();
    }
  });

  test("exposes only the root entry point in package exports", () => {
    expect(manifest.exports).toEqual({ ".": "./index.ts" });
  });
});
