import type { StreetThaiDb } from "@streetthai/db";
import { isConfirmed } from "@streetthai/progress";
import type { NoteLast, SessionStore } from "../billing/session-store.ts";
import type { SharedBrowser } from "../lib/area-owners.ts";
import { endAndHide } from "../lib/ended-area.ts";
import { isPaying } from "../lib/payment-hold.ts";
import type { AreaLocks } from "./area-hold.ts";
import { createAreaRecord, onlyInTurn } from "./area-record.ts";
import { createAskAccount, type AskAccountOptions } from "./ask-account.ts";
import { deleteOldAreas, inArea, type OldAreasOptions } from "./delete-old-areas.ts";
import { createExchange } from "./exchange.ts";
import { exchangeAtMoments, type Surroundings } from "./exchange-moments.ts";
import { createLeftProgress } from "./left-progress.ts";
import { createOwnProgress, type OwnProgressOptions } from "./own-progress.ts";
import { partLeftAreas } from "./part-left-areas.ts";
import {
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
  readonly copyPass: OwnProgressOptions["copyPass"];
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
  /** The last exchange before a sign-out. It answers whether the account holds everything now, and never rejects. */
  sendLast(): Promise<boolean>;
  readonly noteLast: NoteLast;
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
    isPaying: () => isPaying(openLocks),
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
    endSession: (token) =>
      browser.endSession?.(token) ?? endAndHide(browser, session, token, own.noteLast),
    ask: createAskAccount(options),
    openLocks,
    onNews: options.onNews,
  });
  const others = { openAll, inAreaTurn, inSavedTurn, openDatabase, today, newId };
  const unclaimed: UnclaimedOptions = { ...others, area, session, record, openOwn: options.openDb };

  return {
    async start() {
      if (session.read() !== null) await options.openDb().catch(() => undefined);
      await exchangeAtMoments({ ...options, exchange });
      await deleteOldAreas({ ...options, ...others });
    },
    async sendLast() {
      await own.noteLast(() => {}).catch(() => undefined);
      await exchange({ onlyIfWaiting: true, afterOthers: true, isGoodbye: true }).catch(
        () => undefined,
      );
      return record.look().then(
        ({ now }) => isConfirmed(now),
        () => false,
      );
    },
    noteLast: own.noteLast,
    async findUnclaimed() {
      const question = await own.find();
      if (question !== undefined) return question;
      if (session.read() !== null) await partLeftAreas({ ...others, newName: browser.newName });
      return findUnclaimed(unclaimed);
    },
    async findAllUnclaimed() {
      const question = await own.find();
      if (question !== undefined) return [question];
      if (session.read() !== null) await partLeftAreas({ ...others, newName: browser.newName });
      return findAllUnclaimed(unclaimed);
    },
    left: createLeftProgress(browser, session, record, (prefix) =>
      inArea(others, prefix, (one) => one.look()),
    ),
  };
}
