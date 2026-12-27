import type { AnyRouter, RouterHistory } from "@tanstack/react-router";

/** What the guard asks of the browser. */
export interface Connection {
  /** Tells at once, and at each change, whether the phone has no connection. */
  readonly watch: (tell: (isOffline: boolean) => void) => void;
  /** Whether the phone has stored the app, so that every screen opens without a signal. */
  readonly isAppStored: () => boolean;
  /** Whether the server answers after all. */
  readonly doesServerAnswer: () => Promise<boolean>;
}

/**
 * Keeps the open page when the next screen cannot load because the phone has no connection. Without this the
 * router loads the whole page anew, which it does for a file that a new release replaced, and the browser's
 * error page takes the place of the page that still worked. With a connection no move is held, however slow
 * it is, and the way back and forward never is. A held move gives way to every later one. One that waits only
 * for the answer of the server goes on when the connection is back, because that answer may never come.
 */
export function stayWithoutSignal(router: AnyRouter, connection: Connection): void {
  const history: RouterHistory = router.history;
  let letGo: (() => void) | undefined;
  let latest = 0;
  let signal = Promise.withResolvers<true>();
  connection.watch((isOffline) => {
    letGo?.();
    if (isOffline) signal = Promise.withResolvers();
    else signal.resolve(true);
    letGo = isOffline ? history.block({ enableBeforeUnload: false, blockerFn: stays }) : undefined;
  });

  async function stays({ action, currentLocation, nextLocation }: Move): Promise<boolean> {
    latest += 1;
    const move = latest;
    if (action !== "PUSH" && action !== "REPLACE") return false;
    if (currentLocation.pathname === nextLocation.pathname || connection.isAppStored()) {
      return false;
    }
    const opens =
      (await canOpen(router, nextLocation.href)) ||
      (await Promise.race([signal.promise, connection.doesServerAnswer()]));
    return !opens || move !== latest || history.location !== currentLocation;
  }
}

type Move = Parameters<Parameters<RouterHistory["block"]>[0]["blockerFn"]>[0];

/** Asks the server for a file that the worker never stores, so the answer is not from the phone. */
export function createConnection(): Connection {
  return {
    watch: (tell) => {
      tell(!navigator.onLine);
      window.addEventListener("offline", () => tell(true));
      window.addEventListener("online", () => tell(false));
    },
    isAppStored: () => (navigator.serviceWorker?.controller ?? null) !== null,
    doesServerAnswer: () =>
      fetch("/sw.js", { method: "HEAD", cache: "no-store" }).then(
        () => true,
        () => false,
      ),
  };
}

/** Loads the data and the code of a screen. The router tells of data that failed, and not of code. */
async function canOpen(router: AnyRouter, href: string): Promise<boolean> {
  const matches = await router.preloadRoute({ to: href });
  if (matches === undefined) return false;
  return matches.every(
    ({ status, routeId }) =>
      status !== "error" && isCodeLoaded(router.routesById[routeId]?.options.component),
  );
}

interface MaybeLazy {
  readonly preload?: unknown;
}

/** A lazy component loses its `preload` once its code is there. */
function isCodeLoaded(component: MaybeLazy | undefined): boolean {
  return component?.preload === undefined;
}
