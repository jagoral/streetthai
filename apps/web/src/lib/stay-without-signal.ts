import type { AnyRouter, RouterHistory } from "@tanstack/react-router";

/** What the guard asks of the browser. */
export interface Connection {
  /** Settles when the phone has stored the app, so that every screen opens without a signal. */
  readonly appStored: Promise<void>;
  /** Whether the server answers now. */
  readonly doesServerAnswer: () => Promise<boolean>;
}

/**
 * Keeps the open page when the next screen cannot load because there is no signal. Without this the router
 * loads the whole page anew, which it does for a file that a new release replaced, and the browser's error
 * page takes the place of the page that still worked. When the server answers, the router goes on as usual.
 * The latest move wins: one that still loads when the Learner makes another never opens. The way back and
 * forward is never held, and once the app is stored nothing is.
 */
export function stayWithoutSignal(router: AnyRouter, connection: Connection): void {
  const history: RouterHistory = router.history;
  let latest = 0;
  const letGo = history.block({
    enableBeforeUnload: false,
    blockerFn: async ({ action, currentLocation, nextLocation }) => {
      latest += 1;
      const move = latest;
      if (action !== "PUSH" && action !== "REPLACE") return false;
      if (currentLocation.pathname === nextLocation.pathname) return false;
      const opens =
        (await canOpen(router, nextLocation.href)) || (await connection.doesServerAnswer());
      return !opens || move !== latest;
    },
  });
  void connection.appStored.then(letGo);
}

/** Asks the server for a file that the worker never stores, so the answer is not from the phone. */
export function createConnection(): Connection {
  return {
    appStored: new Promise((resolve) => {
      const worker = navigator.serviceWorker;
      if (worker === undefined) return;
      if (worker.controller !== null) resolve();
      worker.addEventListener("controllerchange", () => resolve(), { once: true });
    }),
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
