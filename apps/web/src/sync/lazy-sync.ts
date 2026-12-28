import type { NoteLast, SessionStore } from "../billing/session-store.ts";
import type { LeftProgress, RemovableProgress } from "../features/settings/left-progress.ts";
import type { UnclaimedOffer } from "../features/settings/unclaimed-row.tsx";
import { endedKey, leaveToOwner } from "../lib/area.ts";
import { endAndHide, endedAreas, followEnd, hiddenAccount, startEmpty } from "../lib/ended-area.ts";
import { showsLeftProgress, type SharedBrowser } from "../lib/area-owners.ts";
import { forgetSignOut, readSignOut } from "../lib/signed-out.ts";
import type { Sync } from "./create-sync.ts";
import type { UnclaimedQuestion } from "./unclaimed.ts";

/** What the screens can do with progress and an account. It loads the code of it when somebody asks. */
export interface ProgressSync {
  /** Call it when the page can be used. A second call does nothing. */
  start(): void;
  /**
   * The last exchange before a sign-out. It answers whether the account holds everything now, never rejects, and takes three
   * seconds at most. When it takes longer, nobody knows.
   */
  sendLast(): Promise<boolean>;
  /**
   * Ends the session with this token, which the server does not know any more, after three seconds at most, and hides what
   * its owner has learned.
   */
  endSession(token: string): Promise<void>;
  /** Hides what an ended session has left in sight, once no payment is open. Call it at each look. */
  followEnd(): Promise<void>;
  /** Looks for progress to ask about, once the first exchange is over. */
  lookOnce(): Promise<UnclaimedQuestion | undefined>;
  /**
   * Resolves once the exchange of a start or a sign-in is over, so that this device knows what the account holds. It never
   * rejects, and takes five seconds at most.
   */
  whenNewest(): Promise<void>;
  readonly loadAnew: () => void;
  readonly left: LeftProgress;
  readonly unclaimed: UnclaimedOffer;
}

/** Holds the last day on which somebody closed the question whose progress of an ended session it is. */
export const askedOwnerKey = "streetthai.asked-owner.v1";

/** So long a sign-out waits for the account, and for the code that sends. */
export const longestGoodbye = 3_000;

/** So long somebody who signs in on the first page waits for the account. */
const longestWelcome = 5_000;

/** `load` is called at most once at a time, and again after it failed. */
export function createLazySync(
  browser: Pick<SharedBrowser, "area" | "openAll" | "inTurn" | "newName" | "loadAnew">,
  session: Pick<SessionStore, "read" | "write">,
  load: () => Promise<Sync>,
  sleep: (ms: number) => Promise<void>,
  whenToStart: () => Promise<void>,
  today: () => string,
  meaningOf: UnclaimedOffer["meaningOf"],
  openTabStorage?: Parameters<typeof forgetSignOut>[0],
): ProgressSync {
  let loading: Promise<Sync> | undefined;
  let hasStarted = false;
  const started = Promise.withResolvers<void>();
  const loadAnew = () => browser.loadAnew();
  function isThere(): boolean {
    try {
      return showsLeftProgress(browser, session);
    } catch {
      return false;
    }
  }

  /** An area with the mark of an end is about to be hidden, or waits for that until a payment is over. */
  const isInSightToAsk = () => {
    if (!isThere()) return false;
    const storage = browser.area.openStorage();
    return storage.getItem(endedKey) === null && storage.getItem(askedOwnerKey) !== today();
  };

  const removable = (prefix: string, hint: string | null): RemovableProgress => ({
    id: prefix,
    hint: hint ?? undefined,
    isAllSent: async () => (await sync()).left.isAllSent(prefix),
    remove: async () => (await sync()).left.remove(prefix),
  });

  function toRemove(): readonly RemovableProgress[] {
    try {
      if (session.read() !== null) return [];
      const all = browser.openAll();
      const here = browser.area.prefix();
      return [...(isThere() ? [here] : []), ...endedAreas(all)].map((prefix) =>
        removable(prefix, all.getItem(prefix + endedKey)),
      );
    } catch {
      return [];
    }
  }

  function sync(): Promise<Sync> {
    loading ??= load().catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
    return loading;
  }

  const noteLast: NoteLast = async (end) => {
    let isOver = false;
    const endOnce = () => {
      if (isOver) return;
      end();
      isOver = true;
    };
    const withoutNote = () => {
      if (isOver) return;
      leaveToOwner(browser.area, session);
      endOnce();
    };
    const noted = sync().then((one) => one.noteLast(endOnce), withoutNote);
    await Promise.race([noted, sleep(longestGoodbye).then(withoutNote)]);
  };

  const hidden = () => {
    try {
      return hiddenAccount(browser, session);
    } catch {
      return undefined;
    }
  };

  const signedOut = () => {
    try {
      return session.read() === null
        ? readSignOut(browser.area.prefix(), openTabStorage)
        : undefined;
    } catch {
      return undefined;
    }
  };

  return {
    start() {
      if (hasStarted) return;
      hasStarted = true;
      whenToStart()
        .then(sync)
        .then((one) => one.start())
        .catch(() => undefined)
        .finally(started.resolve);
    },
    sendLast() {
      const sent = sync().then(
        (one) => one.sendLast(),
        () => false,
      );
      return Promise.race([sent, sleep(longestGoodbye).then(() => false)]);
    },
    endSession: (token) => endAndHide(browser, session, token, noteLast),
    followEnd: () => followEnd(browser, session),
    async lookOnce() {
      await started.promise;
      if (session.read() === null) return undefined;
      return (await sync()).findUnclaimed();
    },
    async whenNewest() {
      const over = started.promise.then(sync).then((one) => one.sendLast());
      await Promise.race([over.catch(() => false), sleep(longestWelcome)]);
    },
    loadAnew,
    left: {
      toRemove,
      look: async () => (await sync()).left.look(),
      leave: async () => (await sync()).left.leave(),
      hidden,
      startEmpty: () => startEmpty(browser.openAll()),
      signedOut,
      forgetSignOut: () => forgetSignOut(openTabStorage),
      isToAsk: () => signedOut() !== undefined || hidden() !== undefined || isInSightToAsk(),
      noteAsked() {
        try {
          browser.area.openStorage().setItem(askedOwnerKey, today());
        } catch {
          return;
        }
      },
    },
    unclaimed: { look: async () => (await sync()).findAllUnclaimed(), loadAnew, meaningOf },
  };
}
