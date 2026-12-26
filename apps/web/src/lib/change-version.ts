import type { RouterHistory } from "@tanstack/react-router";
import { isTab } from "./screen-change.ts";

/** What the change of versions asks of the app and the browser. */
export interface Surroundings {
  /** Tells when a new version has taken over from the one that is open, before the files of that one go. */
  readonly onTakeover: (tell: () => void) => void;
  /**
   * Tells when a file of the open version could not be loaded, because the new one replaced it. `true` as the
   * answer says that this is taken care of, so that the router does not load the page anew as well.
   */
  readonly onFileGone: (tell: () => boolean) => void;
  /** Whether this page was loaded anew at its address, by the app or by the Learner. */
  readonly isReload: () => boolean;
  /** Tells when the page that a move leads to has loaded, or has failed. */
  readonly onArrival: (tell: () => void) => void;
  /** Whether the server answers, so that a full load does not end on the browser's own error page. */
  readonly doesServerAnswer: () => Promise<boolean>;
  readonly isSounding: () => boolean;
  /** The open window, such as the checkout, which a full load would close. */
  readonly openWindow: () => Element | null;
  /** The text field the Learner is in, whose text a full load would lose. */
  readonly openField: () => Element | null;
  readonly reload: () => void;
}

/**
 * Changes to a new version of the app at a calm moment. Once a new version has taken over, the next tap from
 * one tab to another loads that tab anew, from the new version. Every other move leaves something that is
 * only in memory: the place in a list, the sound that a click asked for, how the first conversation ended.
 *
 * A file of the open version that is gone brings the change at once, because the page needs it to go on. An
 * open window and a text field hold that back, unless the Learner has moved on from it.
 *
 * On a first visit nothing is stored, so no version takes over and nothing tells of the new one. There a file
 * that is gone loads the page that the Learner is on the way to, when the server answers. Each such load needs
 * a move of the Learner before it, so there is no circle. A page that was just loaded anew and still misses a
 * file shows the error, and the router does not load it once more.
 */
export function changeVersionCalmly(history: RouterHistory, surroundings: Surroundings): void {
  const { isSounding, openWindow, openField } = surroundings;
  let isWaiting = false;
  let left: Element | null = null;
  let from = history.location.pathname;
  let isOnTheWay = false;
  let isLoadedAnew = surroundings.isReload();
  /** A page misses several files at once, and one load is enough for all of them. */
  let isChanging = false;

  /** The history writes the address a moment after it tells of a move, and a reload must not overtake it. */
  function change(): void {
    history.flush();
    surroundings.reload();
  }

  async function changeWithServer(): Promise<void> {
    if (isChanging) return;
    isChanging = true;
    const { location } = history;
    const answers = await surroundings.doesServerAnswer();
    isChanging = answers && history.location === location;
    if (isChanging) change();
  }

  history.subscribe(({ location, action }) => {
    const to = location.pathname;
    if (to === from) return;
    const isCalm = isTab(from) && isTab(to) && !isSounding() && openWindow() === null;
    left = openWindow() ?? openField();
    from = to;
    isOnTheWay = action.type !== "REPLACE";
    if (isOnTheWay) isLoadedAnew = false;
    if (isWaiting && isCalm) change();
  });
  surroundings.onFileGone(() => {
    const inUse = openWindow() ?? openField();
    if (inUse !== null && inUse !== left) return false;
    if (isWaiting) change();
    else if (isOnTheWay) void changeWithServer();
    return isWaiting || isOnTheWay || isLoadedAnew;
  });
  surroundings.onArrival(() => {
    isOnTheWay = false;
  });
  surroundings.onTakeover(() => {
    isWaiting = true;
  });
}

/** Listens to the browser. The first version that takes over an open page is the one the page came with. */
export function createSurroundings(
  app: Pick<Surroundings, "isSounding" | "onArrival" | "doesServerAnswer">,
): Surroundings {
  return {
    ...app,
    isReload: () => {
      const [visit] = performance.getEntriesByType("navigation");
      return visit instanceof PerformanceNavigationTiming && visit.type === "reload";
    },
    openWindow: () => document.querySelector("[role=dialog]"),
    openField: () => document.activeElement?.closest("input, textarea") ?? null,
    onTakeover: (tell) => {
      const worker = navigator.serviceWorker;
      if (worker === undefined) return;
      let isFirst = worker.controller === null;
      worker.addEventListener("controllerchange", () => {
        if (!isFirst) tell();
        isFirst = false;
      });
    },
    onFileGone: (tell) =>
      window.addEventListener("vite:preloadError", (event) => {
        if (tell()) event.preventDefault();
      }),
    reload: () => window.location.reload(),
  };
}
