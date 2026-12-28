import type { CreateDbOptions, PoliteParticle, StreetThaiDb } from "@streetthai/db";
import { use } from "react";
import type { SettingStorage } from "../audio/click-sounds-setting.ts";
import { createLearnerVoiceStore, type LearnerVoiceStore } from "./learner-voice-store.ts";

/** Options for a lazily opened, client-only StreetThai database. */
export interface DbConnectionOptions<TInternals, TInstanceCreationOptions> {
  /** Loads the RxDB storage adapter; called once, on the client, when the database first opens. */
  readonly loadStorage: () => Promise<
    CreateDbOptions<TInternals, TInstanceCreationOptions>["storage"]
  >;
  /** Resolves when an opening that can wait may load the database's code. Without it, that is at once. */
  readonly whenToLoad?: () => Promise<void>;
  /** Database name isolating persisted data (defaults to the `@streetthai/db` default). */
  readonly name?: string;
  /** Where the polite word is marked for the first moment of the app. Without it, nothing is marked. */
  readonly openStorage?: () => SettingStorage;
  /**
   * Runs once the database is open, before anybody gets it, and answers whether its saved phrases may be used in this
   * visit. Settings and the Pass open in any case.
   */
  readonly onOpen?: (db: StreetThaiDb) => Promise<boolean>;
  /** Ends the wait for the saved polite word. Without it, the wait has no end. */
  readonly sleep?: (ms: number) => Promise<void>;
}

/** An open StreetThai database together with the polite particles a Learner can choose from. */
export interface OpenStreetThaiDb {
  /** The open database and its TanStack DB collections. */
  readonly db: StreetThaiDb;
  /** Every polite particle a Learner can choose, in display order. */
  readonly politeParticles: readonly PoliteParticle[];
}

/** How soon somebody needs the database. */
export interface OpenOptions {
  /** For an opening that the Learner did not ask for. It lets the first clip of the page go first. */
  readonly canWait?: boolean;
}

/** Shared handle that opens the StreetThai database at most once per connection. */
export interface DbConnection {
  /**
   * Opens the database on first call and returns the same promise afterwards. A call without `canWait`, as
   * for a write, also ends the wait of an earlier one.
   */
  open(options?: OpenOptions): Promise<OpenStreetThaiDb>;
  /** The database once it is open. */
  current(): OpenStreetThaiDb | undefined;
  /** The Learner's polite word, which is there before the database is, and without it. */
  readonly learner: LearnerVoiceStore;
}

/**
 * The code of the database did not come, as without a signal or after a new release replaced its files. The
 * browser does not ask for it again before the page is loaded anew, so the database stays closed until then.
 */
export class DbCodeMissingError extends Error {
  constructor(cause: unknown) {
    super(`The code of the database could not be loaded: ${String(cause)}`, { cause });
    this.name = "DbCodeMissingError";
  }
}

/** Creates a connection whose database (and `@streetthai/db` code) loads only when first opened. */
export function createDbConnection<TInternals, TInstanceCreationOptions>(
  options: DbConnectionOptions<TInternals, TInstanceCreationOptions>,
): DbConnection {
  let opening: Promise<OpenStreetThaiDb> | undefined;
  let opened: OpenStreetThaiDb | undefined;
  const { promise: isNeeded, resolve: need } = Promise.withResolvers<void>();

  async function openAndKeep(): Promise<OpenStreetThaiDb> {
    await Promise.race([isNeeded, options.whenToLoad?.()]);
    opened = await openStreetThaiDb(options);
    return opened;
  }

  function open({ canWait = false }: OpenOptions = {}): Promise<OpenStreetThaiDb> {
    if (!canWait) need();
    opening ??= openAndKeep();
    return opening;
  }

  return {
    open,
    current: () => opened,
    learner: createLearnerVoiceStore({
      open,
      openStorage: options.openStorage ?? noStorage,
      sleep: options.sleep ?? forever,
    }),
  };
}

/**
 * Client hook that suspends until the connection's database is open; a failure to open reaches
 * the nearest error boundary. It does not suspend for a database that is already open, because React
 * keeps a fallback on screen for 300 ms.
 */
export function useStreetThaiDb(connection: DbConnection): OpenStreetThaiDb {
  return connection.current() ?? use(connection.open());
}

const nothingKept: SettingStorage = { getItem: () => null, setItem: () => {} };
const noStorage = () => nothingKept;
const forever = () => new Promise<void>(() => {});

async function openStreetThaiDb<TInternals, TInstanceCreationOptions>(
  options: DbConnectionOptions<TInternals, TInstanceCreationOptions>,
): Promise<OpenStreetThaiDb> {
  if (import.meta.env.SSR) {
    throw new ClientOnlyDbError();
  }
  const { createDb, closedMemoryBank, politeParticles, storage } = await loadCode(options);
  const db = await createDb({
    storage,
    ...(options.name === undefined ? {} : { name: options.name }),
  });
  await Promise.all([
    db.learnerSettings.preload(),
    db.entitlement.preload(),
    db.passDetails.preload(),
  ]);
  const mayUse = (await options.onOpen?.(db)) ?? true;
  if (mayUse) return { db, politeParticles };
  return {
    db: { ...db, memoryBank: closedMemoryBank(new SavedPhrasesHeldError()) },
    politeParticles,
  };
}

/** A missing file can also come back as an empty module, because the page may be about to load anew. */
async function loadCode<TInternals, TInstanceCreationOptions>({
  loadStorage,
}: DbConnectionOptions<TInternals, TInstanceCreationOptions>) {
  try {
    const [module, storage] = await Promise.all([import("@streetthai/db"), loadStorage()]);
    return {
      createDb: module.createDb,
      closedMemoryBank: module.closedMemoryBank,
      politeParticles: module.politeParticles,
      storage,
    };
  } catch (error) {
    throw new DbCodeMissingError(error);
  }
}

/** Nobody could look whose the saved phrases are, so they stay closed until the next start. */
class SavedPhrasesHeldError extends Error {
  constructor() {
    super("The saved phrases could not be read");
    this.name = "SavedPhrasesHeldError";
  }
}

class ClientOnlyDbError extends Error {
  constructor() {
    super("The StreetThai database opens only in the browser");
    this.name = "ClientOnlyDbError";
  }
}
