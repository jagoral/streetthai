import type { AnyRouter, RouterHistory } from "@tanstack/react-router";

/** What the guard asks of the browser. */
export interface Connection {
  /** Whether the phone has stored the app, so that every screen opens without a signal. */
  readonly isAppStored: () => boolean;
  /** Whether the server answers now. */
  readonly doesServerAnswer: () => Promise<boolean>;
}

/**
 * Keeps the open page when the next screen cannot load because there is no signal. Without this the router
 * loads the whole page anew, which it does for a file that a new release replaced, and the browser's error
 * page takes the place of the page that still worked. When the server answers, the router goes on as usual.
 */
export function stayWithoutSignal(router: AnyRouter, connection: Connection): void {
  const history: RouterHistory = router.history;
  history.block({
    enableBeforeUnload: false,
    blockerFn: async ({ currentLocation, nextLocation }) => {
      if (connection.isAppStored() || currentLocation.pathname === nextLocation.pathname) {
        return false;
      }
      if (await canOpen(router, nextLocation.href)) return false;
      return !(await connection.doesServerAnswer());
    },
  });
}

/** Asks the server for a file that the worker never stores, so the answer is not from the phone. */
export function createConnection(): Connection {
  return {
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
