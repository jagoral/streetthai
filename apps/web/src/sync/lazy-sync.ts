import type { NoteLast, SessionStore } from "../billing/session-store.ts";
import type { LeftProgress } from "../features/settings/left-progress.ts";
import type { UnclaimedOffer } from "../features/settings/unclaimed-rows.tsx";
import { leaveToOwner } from "../lib/area.ts";
import { showsLeftProgress, type SharedBrowser } from "../lib/area-owners.ts";
import type { Sync } from "./create-sync.ts";
import type { UnclaimedQuestion } from "./unclaimed.ts";

/** What the screens can do with progress and an account. It loads the code of it when somebody asks. */
export interface ProgressSync {
  /** Call it when the page can be used. A second call does nothing. */
  start(): void;
  /** The last exchange before a sign-out. It never rejects, and takes three seconds at most. */
  sendLast(): Promise<void>;
  /** It ends the session after three seconds at most. */
  readonly noteLast: NoteLast;
  /** Looks for progress to ask about, once the first exchange is over. */
  lookOnce(): Promise<UnclaimedQuestion | undefined>;
  readonly loadAnew: () => void;
  readonly left: LeftProgress;
  readonly unclaimed: UnclaimedOffer;
}

/** Holds the last day on which somebody closed the question whose progress of an ended session it is. */
export const askedOwnerKey = "streetthai.asked-owner.v1";

/** So long a sign-out waits for the account, and for the code that sends. */
export const longestGoodbye = 3_000;

/** `load` is called at most once at a time, and again after it failed. */
export function createLazySync(
  browser: Pick<SharedBrowser, "area" | "openAll" | "loadAnew">,
  session: Pick<SessionStore, "read">,
  load: () => Promise<Sync>,
  sleep: (ms: number) => Promise<void>,
  whenToStart: () => Promise<void>,
  today: () => string,
  meaningOf: UnclaimedOffer["meaningOf"],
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

  function sync(): Promise<Sync> {
    loading ??= load().catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
    return loading;
  }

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
        () => undefined,
      );
      return Promise.race([sent, sleep(longestGoodbye)]);
    },
    async noteLast(end) {
      let isOver = false;
      const endOnce = () => {
        if (isOver) return;
        isOver = true;
        end();
      };
      const withoutNote = () => {
        if (isOver) return;
        leaveToOwner(browser.area, session);
        endOnce();
      };
      const noted = sync().then((one) => one.noteLast(endOnce), withoutNote);
      await Promise.race([noted, sleep(longestGoodbye).then(withoutNote)]);
    },
    async lookOnce() {
      await started.promise;
      if (session.read() === null) return undefined;
      return (await sync()).findUnclaimed();
    },
    loadAnew,
    left: {
      isThere,
      isAllSent: async () => (await sync()).left.isAllSent(),
      remove: async () => (await sync()).left.remove(),
      leave: async () => (await sync()).left.leave(),
      isToAsk: () => isThere() && browser.area.openStorage().getItem(askedOwnerKey) !== today(),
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
