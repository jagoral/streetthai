import type { StreetThaiDb } from "@streetthai/db";
import type { SessionStore } from "../billing/session-store.ts";
import type { SharedBrowser } from "../lib/area-owners.ts";
import type { AreaLocks } from "./area-hold.ts";
import { createAreaRecord, onlyInTurn } from "./area-record.ts";
import { createAskAccount, type AskAccountOptions } from "./ask-account.ts";
import { deleteOldAreas, type OldAreasOptions } from "./delete-old-areas.ts";
import { createExchange } from "./exchange.ts";
import { exchangeAtMoments, type Surroundings } from "./exchange-moments.ts";
import { createLeftProgress } from "./left-progress.ts";
import { createOwnProgress } from "./own-progress.ts";
import { lookIntoFirst } from "./older-saves.ts";
import {
  closedKey,
  findAllUnclaimed,
  findUnclaimed,
  type UnclaimedOptions,
  type UnclaimedQuestion,
} from "./unclaimed.ts";

export interface SyncOptions
  extends
    AskAccountOptions,
    Pick<OldAreasOptions, "openDatabase" | "deleteDatabase" | "emptyDatabase"> {
  readonly browser: SharedBrowser;
  readonly session: SessionStore;
  /** The database of the area of this tab. */
  readonly openDb: () => Promise<Pick<StreetThaiDb, "memoryBank">>;
  readonly openLocks: () => AreaLocks & LockManager;
  readonly surroundings: Surroundings;
  readonly now: () => number;
  readonly today: () => string;
  readonly newId: () => string;
  /** Called when the area holds something from another device. */
  readonly onNews: () => void;
}

/** Everything that the app does with progress and an account. ADR-0008, "Progress follows the account". */
export interface Sync {
  /** Exchanges now and at every later moment, and deletes what somebody signed out of. Call it once. */
  start(): Promise<void>;
  /** The last exchange before a sign-out. It never rejects. */
  sendLast(): Promise<void>;
  findUnclaimed(): Promise<UnclaimedQuestion | undefined>;
  findAllUnclaimed(): Promise<readonly UnclaimedQuestion[]>;
  readonly left: ReturnType<typeof createLeftProgress>;
}

/** Connects the parts. It has the names of the locks that the taps on Save and the sign-in take too. */
export function createSync(options: SyncOptions): Sync {
  const { browser, session, openLocks, openDatabase, today, newId } = options;
  const { area, openAll } = browser;
  const inAreaTurn = onlyInTurn("streetthai.area", openLocks);
  const inSavedTurn = onlyInTurn("streetthai.saved", openLocks);
  const record = createAreaRecord({
    openStorage: area.openStorage,
    openMemoryBank: async () => (await options.openDb()).memoryBank,
    inTurn: inSavedTurn,
    today,
    newId,
  });
  const own = createOwnProgress({
    ...options,
    ...browser,
    session,
    record,
    inAreaTurn,
    inSavedTurn,
  });
  const exchange = createExchange({
    area,
    session,
    record,
    isAllTheirs: own.isAllTheirs,
    ask: createAskAccount(options),
    openLocks,
    onNews: options.onNews,
  });
  const others = { openAll, inAreaTurn, inSavedTurn, openDatabase, today, newId };
  const unclaimed: UnclaimedOptions = { ...others, area, session, record, openOwn: options.openDb };

  /** It comes before the others, because nothing is sent before there is an answer. */
  async function findAmongOwn(): Promise<UnclaimedQuestion | undefined> {
    const question = await own.find();
    return question && { ...question, isAmongOwn: true, later: noteClosed };
  }

  async function noteClosed(): Promise<void> {
    area.openStorage().setItem(closedKey, today());
  }

  return {
    async start() {
      if (session.read() !== null) await options.openDb().catch(() => undefined);
      await exchangeAtMoments({ ...options, exchange });
      await lookIntoFirst({ ...browser, inTurn: inAreaTurn }, openDatabase).catch(() => undefined);
      await deleteOldAreas({ ...options, ...others });
    },
    async sendLast() {
      await exchange({ onlyIfWaiting: true, afterOthers: true }).catch(() => undefined);
    },
    async findUnclaimed() {
      const amongOwn = await findAmongOwn();
      if (amongOwn === undefined) return findUnclaimed(unclaimed);
      return area.openStorage().getItem(closedKey) === today() ? undefined : amongOwn;
    },
    async findAllUnclaimed() {
      const amongOwn = await findAmongOwn();
      return amongOwn === undefined ? findAllUnclaimed(unclaimed) : [amongOwn];
    },
    left: createLeftProgress(browser, session, record),
  };
}
