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
import { createQueue, readDocument, writeDocument } from "./documents.ts";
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
  passDetailsId,
  passDetailsRxSchema,
  passDetailsSchema,
  toPassDetailsDocument,
  type PassDetailsDocument,
} from "./pass-details.ts";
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

/** The collection with the details of the monthly Thailand Pass. */
export type PassDetailsCollection = Collection<
  PassDetailsDocument,
  string,
  UtilsRecord,
  typeof passDetailsSchema,
  PassDetailsDocument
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
  /** TanStack DB collection for what the monthly Thailand Pass adds to the Entitlement cache. */
  readonly passDetails: PassDetailsCollection;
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
  /** Calls `onChange` when the cached Entitlement or its details may have changed, until the answer is called. */
  onEntitlementChange(onChange: () => void): () => void;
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
    pass_details: {
      schema: passDetailsRxSchema,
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

  const passDetails = createCollection(
    rxdbCollectionOptions({
      id: `${name}:pass_details`,
      rxCollection: collections.pass_details,
      schema: passDetailsSchema,
    }),
  );

  const memoryBank = await openMemoryBank(rxDatabase, name);

  const settingsInOrder = createQueue();
  const entitlementInOrder = createQueue();

  async function readStoredEntitlement(): Promise<OfflineEntitlementCache | undefined> {
    const stored = await readDocument(collections.entitlement, ENTITLEMENT_CACHE_ID);
    if (stored === undefined) return undefined;
    return toOfflineEntitlementCache(
      stored,
      await readDocument(collections.pass_details, passDetailsId(stored)),
    );
  }

  /**
   * The details come first, so a crash in between leaves the earlier state whole. Most answers of the server
   * change nothing in them, and then they are not written again.
   */
  async function writeEntitlement(
    cache: OfflineEntitlementCache,
    stored: OfflineEntitlementCache | undefined,
  ): Promise<void> {
    const document = toEntitlementCacheDocument(cache);
    const details = toPassDetailsDocument(passDetailsId(document), cache);
    if (stored === undefined || !hasSamePassDetails(stored, details)) {
      await writeDocument(collections.pass_details, details);
    }
    await writeDocument(collections.entitlement, document);
  }

  function readShownEntitlement(): OfflineEntitlementCache | undefined {
    const document = entitlement.get(ENTITLEMENT_CACHE_ID);
    return (
      document && toOfflineEntitlementCache(document, passDetails.get(passDetailsId(document)))
    );
  }

  function reconcileEntitlement(
    snapshot: EntitlementSnapshotInput,
    deviceNow: Date,
  ): Promise<OfflineEntitlementCache> {
    return entitlementInOrder(async () => {
      const stored = await readStoredEntitlement();
      const next = reconcileOfflineEntitlement(stored?.highWaterAt ?? null, snapshot, deviceNow);
      await writeEntitlement(next, stored);
      return next;
    });
  }

  return {
    learnerSettings,
    entitlement,
    passDetails,
    memoryBank,
    politeParticle() {
      return learnerSettings.get(LEARNER_SETTINGS_ID)?.politeParticle;
    },
    savePoliteParticle(politeParticle) {
      return settingsInOrder(() =>
        writeDocument(collections.learner_settings, { id: LEARNER_SETTINGS_ID, politeParticle }),
      );
    },
    onEntitlementChange(onChange) {
      const subscriptions = [
        entitlement.subscribeChanges(onChange),
        passDetails.subscribeChanges(onChange),
      ];
      return () => {
        for (const subscription of subscriptions) subscription.unsubscribe();
      };
    },
    entitlementCache: readShownEntitlement,
    readOfflineEntitlement(deviceNow, config = DEFAULT_ENTITLEMENT_CONFIG) {
      const shown = readShownEntitlement();
      return shown === undefined
        ? freeEvaluation(deviceNow)
        : evaluateOfflineEntitlement(shown, deviceNow, config);
    },
    evaluateEntitlement(deviceNow, config = DEFAULT_ENTITLEMENT_CONFIG) {
      return entitlementInOrder(async () => {
        const stored = await readStoredEntitlement();
        if (stored === undefined) {
          return freeEvaluation(deviceNow);
        }
        const evaluation = evaluateOfflineEntitlement(stored, deviceNow, config);
        if (evaluation.highWaterAt.getTime() > stored.highWaterAt.getTime()) {
          await writeDocument(
            collections.entitlement,
            toEntitlementCacheDocument({ ...stored, highWaterAt: evaluation.highWaterAt }),
          );
        }
        return evaluation;
      });
    },
    reconcileEntitlement,
    async clearEntitlement(deviceNow) {
      const cleared = await reconcileEntitlement(
        { status: "free", expiresAt: null, passEndedAt: null, checkedAt: deviceNow },
        deviceNow,
      );
      const kept = passDetailsId(toEntitlementCacheDocument(cleared));
      await collections.pass_details.find({ selector: { id: { $ne: kept } } }).remove();
      return cleared;
    },
    async close() {
      try {
        await Promise.all([
          learnerSettings.cleanup(),
          entitlement.cleanup(),
          passDetails.cleanup(),
          memoryBank.close(),
        ]);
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
  pass_details: RxCollection<PassDetailsDocument>;
}

function hasSamePassDetails(
  stored: OfflineEntitlementCache,
  details: PassDetailsDocument,
): boolean {
  const id = passDetailsId(toEntitlementCacheDocument(stored));
  return JSON.stringify(toPassDetailsDocument(id, stored)) === JSON.stringify(details);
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
    pass: null,
    freeDays: null,
  };
}
