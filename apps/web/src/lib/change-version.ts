import type { RouterHistory } from "@tanstack/react-router";
import { isTab } from "./screen-change.ts";

/** What the change of versions asks of the app and the browser. */
export interface Surroundings {
  /** Tells when a new version has taken over from the one that is open, before the files of that one go. */
  readonly onTakeover: (tell: () => void) => void;
  /** Tells when the version that took over is ready to answer. Until then a full load would wait for it. */
  readonly onReady: (tell: () => void) => void;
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
  /** `false`, once the Learner has waited long enough for that answer. */
  readonly patience: () => Promise<false>;
  /** Told while the server is asked, and until the full load after a yes, so that no error shows meanwhile. */
  readonly onAsking: (isAsking: boolean) => void;
  readonly isSounding: () => boolean;
  /** The open window, such as the checkout, which a full load would close. */
  readonly openWindow: () => Element | null;
  /** The text field the Learner is in, whose text a full load would lose. */
  readonly openField: () => Element | null;
  /** Whether any text field on the page holds words, also one the Learner is not in. */
  readonly holdsText: () => boolean;
  readonly reload: () => void;
  /** The time in ms, which goes on while the phone sleeps. */
  readonly now: () => number;
  /** Tells of a tap, a key and a moved focus. */
  readonly onTouch: (tell: () => void) => void;
  /** Tells of each scroll, also one that the router makes. */
  readonly onScroll: (tell: () => void) => void;
  /** Tells when the app goes to the background, and when it is back in front. */
  readonly onSight: (tell: (isInFront: boolean) => void) => void;
  /**
   * Tells when it is time to look for a new version: once the page has loaded, now and then, and when the
   * signal is back. WebKit does not look by itself when the app opens again in a browser that still runs.
   */
  readonly onLookTime: (tell: () => void) => void;
  /** Asks the server for a new version. One that is there takes over once it is stored. */
  readonly look: () => void;
  /** When this tab last loaded a new version by itself, also before the page was loaded anew. */
  readonly lastLoad: () => number | undefined;
  /** Notes the time of such a load. `false` when the browser keeps no notes. */
  readonly noteLoad: (time: number) => boolean;
}

/**
 * Changes to a new version of the app before the Learner has touched the page, or else at a calm moment.
 *
 * The phone opens the app from its store, so the first page after a release is an old one. When the new
 * version takes over soon after that and nothing was touched, the page loads anew at once. A return after a
 * long absence counts as such an opening, except on a page whose progress is only in memory. One tab does
 * this once a minute at most, so there is no circle while two servers answer with two versions.
 *
 * After a touch the change waits. Once a new version has taken over, the next tap from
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
  const { isSounding, openWindow, openField, now } = surroundings;
  let isWaiting = false;
  let left: Element | null = null;
  let from = history.location.pathname;
  let isOnTheWay = false;
  let isLoadedAnew = surroundings.isReload();
  /** A page misses several files at once, and one load is enough for all of them. */
  let isChanging = false;
  /** When the page was opened, until the Learner touches it. */
  let openedAt: number | undefined = now();
  let leftAt: number | undefined;

  /** The history writes the address a moment after it tells of a move, and a reload must not overtake it. */
  function change(): void {
    history.flush();
    surroundings.reload();
  }

  function changeUntouched(): void {
    const time = now();
    if (!isWaiting || openedAt === undefined || time - openedAt > soon) return;
    if (isSounding() || openWindow() !== null || openField() !== null) return;
    if (surroundings.holdsText()) return;
    const last = surroundings.lastLoad();
    if (last !== undefined && Math.abs(time - last) < betweenLoads) return;
    if (surroundings.noteLoad(time)) change();
  }

  async function changeWithServer(): Promise<void> {
    if (isChanging) return;
    isChanging = true;
    surroundings.onAsking(true);
    const { location } = history;
    const answers = await Promise.race([surroundings.doesServerAnswer(), surroundings.patience()]);
    isChanging = answers && history.location === location;
    if (isChanging) change();
    else surroundings.onAsking(false);
  }

  history.subscribe(({ location, action }) => {
    const to = location.pathname;
    if (to === from) return;
    const isCalm = isTab(from) && isTab(to) && !isSounding() && openWindow() === null;
    left = openWindow() ?? openField();
    from = to;
    isOnTheWay = action.type !== "REPLACE";
    if (isOnTheWay) {
      isLoadedAnew = false;
      openedAt = undefined;
    }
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
  surroundings.onReady(changeUntouched);
  surroundings.onTouch(() => {
    openedAt = undefined;
  });
  surroundings.onScroll(() => {
    if (openedAt !== undefined && now() - openedAt > settling) openedAt = undefined;
  });
  surroundings.onSight((isInFront) => {
    if (!isInFront) {
      leftAt ??= now();
      return;
    }
    if (leftAt === undefined) return;
    const absence = now() - leftAt;
    leftAt = undefined;
    if (absence >= longAbsence && !hasProgress(history.location.pathname)) openedAt = now();
    changeUntouched();
    surroundings.look();
  });
  surroundings.onLookTime(() => {
    if (leftAt === undefined) surroundings.look();
  });
}

/** Whether the app is asking the server for the new version just now. */
export interface Asking {
  readonly isOn: () => boolean;
  readonly set: (isOn: boolean) => void;
  readonly subscribe: (listener: () => void) => () => void;
}

export function createAsking(): Asking {
  const listeners = new Set<() => void>();
  let isAsking = false;
  return {
    isOn: () => isAsking,
    set: (isOn) => {
      isAsking = isOn;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** What the page knows of the workers of the browser. */
export interface Workers extends EventTarget {
  readonly controller: (EventTarget & Pick<ServiceWorker, "state">) | null;
}

/** Listens to the browser. The first version that takes over an open page is the one the page came with. */
export function createSurroundings(
  app: Pick<Surroundings, "isSounding" | "onArrival" | "doesServerAnswer" | "onAsking">,
  worker: Workers | undefined = navigator.serviceWorker,
): Surroundings {
  return {
    ...app,
    patience: () => new Promise((resolve) => setTimeout(() => resolve(false), longestWait)),
    isReload: () => {
      const [visit] = performance.getEntriesByType("navigation");
      return visit instanceof PerformanceNavigationTiming && visit.type === "reload";
    },
    openWindow: () => document.querySelector("[role=dialog]"),
    openField: () => document.activeElement?.closest("input, textarea") ?? null,
    onTakeover: (tell) => {
      if (worker === undefined) return;
      let isFirst = worker.controller === null;
      worker.addEventListener("controllerchange", () => {
        if (!isFirst) tell();
        isFirst = false;
      });
    },
    onReady: (tell) =>
      worker?.addEventListener("controllerchange", () => {
        const next = worker.controller;
        const tellOnceActive = () => {
          if (next?.state !== "activated") return;
          next.removeEventListener("statechange", tellOnceActive);
          tell();
        };
        next?.addEventListener("statechange", tellOnceActive);
        tellOnceActive();
      }),
    holdsText: () => [...document.querySelectorAll(textFields)].some(hasWords),
    now: () => Date.now(),
    onTouch: (tell) => {
      for (const type of touches) {
        window.addEventListener(type, tell, { capture: true, passive: true });
      }
      let focused = document.activeElement;
      window.addEventListener("focusin", ({ target }) => {
        if (target === focused || !(target instanceof Element)) return;
        focused = target;
        tell();
      });
    },
    onScroll: (tell) => window.addEventListener("scroll", tell, { capture: true, passive: true }),
    onSight: (tell) => {
      document.addEventListener("visibilitychange", () =>
        tell(document.visibilityState === "visible"),
      );
      window.addEventListener("pagehide", () => tell(false));
      window.addEventListener("pageshow", () => tell(true));
    },
    onLookTime: (tell) => {
      if (document.readyState === "complete") tell();
      else window.addEventListener("load", tell, { once: true });
      window.addEventListener("online", tell);
      setInterval(tell, betweenLooks);
    },
    look: () => {
      const registration = navigator.serviceWorker?.getRegistration();
      void registration?.then((found) => found?.update()).catch(() => {});
    },
    lastLoad: () => {
      try {
        const time = window.sessionStorage.getItem(lastLoadKey);
        return time === null ? undefined : Number(time);
      } catch {
        return undefined;
      }
    },
    noteLoad: (time) => {
      try {
        window.sessionStorage.setItem(lastLoadKey, String(time));
        return true;
      } catch {
        return false;
      }
    },
    onFileGone: (tell) =>
      window.addEventListener("vite:preloadError", (event) => {
        if (tell()) event.preventDefault();
      }),
    reload: () => window.location.reload(),
  };
}

/** How long an empty page may stand while the server is asked, in ms. */
const longestWait = 5000;

/** How long after opening an untouched page may still load anew, in ms. */
const soon = 20_000;
/** An absence after which a return counts as opening the app, in ms. */
const longAbsence = 5 * 60_000;
/** The shortest time between two loads that no tap asked for, in ms. */
const betweenLoads = 60_000;
/** How often an app that stays open looks for a new version, in ms. */
const betweenLooks = 15 * 60_000;
/** The router puts a page back to its place in this time after opening. No Learner did that scroll. In ms. */
const settling = 1000;
const lastLoadKey = "streetthai.version-load.v1";
const touches = ["pointerdown", "click", "keydown", "wheel", "touchmove", "input"];
const textFields =
  "textarea, input:not([type=radio], [type=checkbox], [type=range], [type=hidden])";

function hasWords(field: Element): boolean {
  return "value" in field && field.value !== "";
}

/**
 * Whether a page may hold progress that is only in memory: the first conversation, the Sound Spelling
 * intro, a Build-up, a Word Set, the price and answer exercises, the checkout and signing in.
 */
function hasProgress(path: string): boolean {
  return /^\/(hello|sounds|prices|answers|plans|phrases\/build|phrases\/words|settings\/account)(\/|$)/.test(
    path,
  );
}
