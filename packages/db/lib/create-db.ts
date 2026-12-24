import {
  DEFAULT_ENTITLEMENT_CONFIG,
  evaluateOfflineEntitlement,
  reconcileOfflineEntitlement,
  type EntitlementConfig,
  type EntitlementSnapshotInput,
  type OfflineEntitlementCache,
  type OfflineEntitlementEvaluation,
} from "@streetthai/entitlements/client";
import { createCollection, type Collection, type UtilsRecord } from "@tanstack/db";
import { rxdbCollectionOptions } from "@tanstack/rxdb-db-collection";
import { addRxPlugin, createRxDatabase, type RxCollection, type RxStorage } from "rxdb";
import { RxDBMigrationSchemaPlugin } from "rxdb/plugins/migration-schema";
import {
  ENTITLEMENT_CACHE_ID,
  entitlementCacheMigrations,
  entitlementCacheRxSchema,
  entitlementCacheSchema,
  toEntitlementCacheDocument,
  toOfflineEntitlementCache,
  type EntitlementCacheDocument,
} from "./entitlement-cache.ts";
import {
  LEARNER_SETTINGS_ID,
  learnerSettingsRxSchema,
  learnerSettingsSchema,
  type LearnerSettings,
  type PoliteParticle,
} from "./learner-settings.ts";
import { openMemoryBank, type MemoryBank } from "./memory-bank.ts";

/** TanStack DB collection exposing the single Learner-settings document. */
export type LearnerSettingsCollection = Collection<
  LearnerSettings,
  string,
  UtilsRecord,
  typeof learnerSettingsSchema,
  LearnerSettings
>;

/** TanStack DB collection exposing the single on-device Entitlement cache document. */
export type EntitlementCacheCollection = Collection<
  EntitlementCacheDocument,
  string,
  UtilsRecord,
  typeof entitlementCacheSchema,
  EntitlementCacheDocument
>;

/** Options for opening a local-first StreetThai database instance. */
export interface CreateDbOptions<TInternals, TInstanceCreationOptions> {
  /** RxDB storage adapter supplied by the caller (for example `getRxStorageDexie()`). */
  readonly storage: RxStorage<TInternals, TInstanceCreationOptions>;
  /** Database name isolating persisted data (defaults to `"streetthai"`). */
  readonly name?: string;
}

/** Handle to an open local-first StreetThai database and its TanStack DB collections. */
export interface StreetThaiDb {
  /** TanStack DB collection for the single Learner-settings document. */
  readonly learnerSettings: LearnerSettingsCollection;
  /** TanStack DB collection for the single on-device Entitlement cache document. */
  readonly entitlement: EntitlementCacheCollection;
  /** The phrases the Learner saved. It may fail to open without taking the rest down. */
  readonly memoryBank: MemoryBank;
  /** The Learner's saved polite particle, or `undefined` before the first save. */
  politeParticle(): PoliteParticle | undefined;
  /**
   * Saves the Learner's polite particle, creating the Learner-settings document on first save;
   * storage serializes concurrent saves so the last one wins, and once preloaded,
   * `learnerSettings` reflects the save when the returned promise resolves.
   */
  savePoliteParticle(politeParticle: PoliteParticle): Promise<void>;
  /** The currently cached Entitlement document decoded to `Date` fields, or `undefined`. */
  entitlementCache(): OfflineEntitlementCache | undefined;
  /**
   * Evaluates the preloaded Entitlement cache synchronously at `deviceNow` without mutating storage.
   */
  readOfflineEntitlement(deviceNow: Date, config?: EntitlementConfig): OfflineEntitlementEvaluation;
  /**
   * Evaluates the persisted Entitlement cache at `deviceNow`, persisting monotonic `highWaterAt`
   * advancement so backward device-clock jumps cannot extend or revive access.
   */
  evaluateEntitlement(
    deviceNow: Date,
    config?: EntitlementConfig,
  ): Promise<OfflineEntitlementEvaluation>;
  /**
   * Immediately reconciles the on-device Entitlement cache to authoritative server truth while
   * keeping `highWaterAt = max(stored, checkedAt, deviceNow)` monotonic.
   */
  reconcileEntitlement(
    snapshot: EntitlementSnapshotInput,
    deviceNow: Date,
  ): Promise<OfflineEntitlementCache>;
  /**
   * Resets cached access to `free` (for example on sign-out) while preserving monotonic `highWaterAt`.
   */
  clearEntitlement(deviceNow: Date): Promise<OfflineEntitlementCache>;
  /** Cleans up collection subscriptions and closes the underlying RxDB database. */
  close(): Promise<void>;
}

/** Opens a local-first StreetThai database on the caller-provided RxDB storage. */
export async function createDb<TInternals, TInstanceCreationOptions>(
  options: CreateDbOptions<TInternals, TInstanceCreationOptions>,
): Promise<StreetThaiDb> {
  addRxPlugin(RxDBMigrationSchemaPlugin);
  const name = options.name ?? DEFAULT_DB_NAME;
  const rxDatabase = await createRxDatabase({
    name,
    storage: options.storage,
  });

  const collections = await rxDatabase.addCollections<StreetThaiRxCollections>({
    learner_settings: {
      schema: learnerSettingsRxSchema,
    },
    entitlement: {
      schema: entitlementCacheRxSchema,
      migrationStrategies: entitlementCacheMigrations,
    },
  });

  const learnerSettings = createCollection(
    rxdbCollectionOptions({
      id: `${name}:learner_settings`,
      rxCollection: collections.learner_settings,
      schema: learnerSettingsSchema,
    }),
  );

  const entitlement = createCollection(
    rxdbCollectionOptions({
      id: `${name}:entitlement`,
      rxCollection: collections.entitlement,
      schema: entitlementCacheSchema,
    }),
  );

  const memoryBank = await openMemoryBank(rxDatabase, name);

  async function readStoredEntitlement(): Promise<OfflineEntitlementCache | undefined> {
    const doc = await collections.entitlement.findOne(ENTITLEMENT_CACHE_ID).exec();
    if (doc === null) {
      return undefined;
    }
    return toOfflineEntitlementCache({
      id: doc.id,
      status: doc.status,
      expiresAt: doc.expiresAt,
      passEndedAt: doc.passEndedAt,
      checkedAt: doc.checkedAt,
      highWaterAt: doc.highWaterAt,
    });
  }

  return {
    learnerSettings,
    entitlement,
    memoryBank,
    politeParticle() {
      return learnerSettings.get(LEARNER_SETTINGS_ID)?.politeParticle;
    },
    async savePoliteParticle(politeParticle) {
      await collections.learner_settings.incrementalUpsert({
        id: LEARNER_SETTINGS_ID,
        politeParticle,
      });
    },
    entitlementCache() {
      const doc = entitlement.get(ENTITLEMENT_CACHE_ID);
      return doc === undefined ? undefined : toOfflineEntitlementCache(doc);
    },
    readOfflineEntitlement(deviceNow, config = DEFAULT_ENTITLEMENT_CONFIG) {
      const doc = entitlement.get(ENTITLEMENT_CACHE_ID);
      if (doc === undefined) {
        return freeEvaluation(deviceNow);
      }
      return evaluateOfflineEntitlement(toOfflineEntitlementCache(doc), deviceNow, config);
    },
    async evaluateEntitlement(deviceNow, config = DEFAULT_ENTITLEMENT_CONFIG) {
      const stored = await readStoredEntitlement();
      if (stored === undefined) {
        return freeEvaluation(deviceNow);
      }
      const evaluation = evaluateOfflineEntitlement(stored, deviceNow, config);
      if (evaluation.highWaterAt.getTime() > stored.highWaterAt.getTime()) {
        await collections.entitlement.incrementalUpsert(
          toEntitlementCacheDocument({
            ...stored,
            highWaterAt: evaluation.highWaterAt,
          }),
        );
      }
      return evaluation;
    },
    async reconcileEntitlement(snapshot, deviceNow) {
      const stored = await readStoredEntitlement();
      const next = reconcileOfflineEntitlement(stored?.highWaterAt ?? null, snapshot, deviceNow);
      await collections.entitlement.incrementalUpsert(toEntitlementCacheDocument(next));
      return next;
    },
    async clearEntitlement(deviceNow) {
      const stored = await readStoredEntitlement();
      const next = reconcileOfflineEntitlement(
        stored?.highWaterAt ?? null,
        { status: "free", expiresAt: null, passEndedAt: null, checkedAt: deviceNow },
        deviceNow,
      );
      await collections.entitlement.incrementalUpsert(toEntitlementCacheDocument(next));
      return next;
    },
    async close() {
      try {
        await Promise.all([learnerSettings.cleanup(), entitlement.cleanup(), memoryBank.close()]);
      } finally {
        await rxDatabase.close();
      }
    },
  };
}

const DEFAULT_DB_NAME = "streetthai";

interface StreetThaiRxCollections {
  learner_settings: RxCollection<LearnerSettings>;
  entitlement: RxCollection<EntitlementCacheDocument>;
}

function freeEvaluation(deviceNow: Date): OfflineEntitlementEvaluation {
  return {
    status: "free",
    hasPaidAccess: false,
    inOfflineAllowance: false,
    expiresAt: null,
    offlineAllowanceEndsAt: null,
    passEndedAt: null,
    highWaterAt: deviceNow,
  };
}
