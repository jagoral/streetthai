import type { SessionStore } from "../billing/session-store.ts";
import type { LeftProgress } from "../features/settings/left-progress.ts";
import type { UnclaimedOffer } from "../features/settings/unclaimed-rows.tsx";
import { showsLeftProgress, type SharedBrowser } from "../lib/area-owners.ts";
import type { Sync } from "./create-sync.ts";
import type { UnclaimedQuestion } from "./unclaimed.ts";

/** What the screens can do with progress and an account. It loads the code of it when somebody asks. */
export interface ProgressSync {
  /** Call it when the page can be used. A second call does nothing. */
  start(): void;
  /** The last exchange before a sign-out. It never rejects, and takes three seconds at most. */
  sendLast(): Promise<void>;
  /** Looks for progress to ask about, once the first exchange is over. */
  lookOnce(): Promise<UnclaimedQuestion | undefined>;
  readonly loadAnew: () => void;
  readonly left: LeftProgress;
  readonly unclaimed: UnclaimedOffer;
}

/** So long a sign-out waits for the account, and for the code that sends. */
export const longestGoodbye = 3_000;

/** `load` is called at most once at a time, and again after it failed. */
export function createLazySync(
  browser: Pick<SharedBrowser, "area" | "loadAnew">,
  session: Pick<SessionStore, "read">,
  load: () => Promise<Sync>,
  sleep: (ms: number) => Promise<void>,
  whenToStart: () => Promise<void>,
): ProgressSync {
  let loading: Promise<Sync> | undefined;
  let hasStarted = false;
  const started = Promise.withResolvers<void>();
  const loadAnew = () => browser.loadAnew();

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
    async lookOnce() {
      await started.promise;
      if (session.read() === null) return undefined;
      return (await sync()).findUnclaimed();
    },
    loadAnew,
    left: {
      isThere: () => showsLeftProgress(browser.area, session),
      isAllSent: async () => (await sync()).left.isAllSent(),
      remove: async () => (await sync()).left.remove(),
    },
    unclaimed: { look: async () => (await sync()).findAllUnclaimed(), loadAnew },
  };
}
