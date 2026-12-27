import type { RouterHistory } from "@tanstack/react-router";

/** What the calm change of versions tells of itself, and the full load it does. */
export interface VersionChange {
  /** Whether a new version has taken over from the one that is open. */
  readonly isWaiting: () => boolean;
  /** Whether a clip sounds, a window is open or the Learner is in a text field. */
  readonly isInUse: () => boolean;
  readonly change: () => void;
}

/** What `openInNewestVersion` asks of the browser. */
export interface OpenPage {
  /** The time in ms, which goes on while the phone sleeps. */
  readonly now: () => number;
  /** Whether the Learner has tapped or pressed a key before anything listened. */
  readonly hasActed: () => boolean;
  /** Whether any text field on the page holds words, also one the Learner is not in. */
  readonly holdsText: () => boolean;
  /** Tells when the version that took over is ready to answer. Until then a full load would wait for it. */
  readonly onReady: (tell: () => void) => void;
  /** Tells of a tap, a key and a moved focus. */
  readonly onTouch: (tell: () => void) => void;
  /** Tells of each scroll, also one that the router makes. */
  readonly onScroll: (tell: () => void) => void;
  /** Tells when the app goes to the background, and when it is back in front. */
  readonly onSight: (tell: (isInFront: boolean) => void) => void;
  /** Tells when it is time to look for a new version again: now and then, and when the signal is back. */
  readonly onLookTime: (tell: () => void) => void;
  /** Asks the server for a new version. One that is there takes over once it is stored. */
  readonly look: () => void;
  /** When this tab last loaded a new version by itself, also before the page was loaded anew. */
  readonly lastLoad: () => number | undefined;
  /** Notes the time of such a load. `false` when the browser keeps no notes. */
  readonly noteLoad: (time: number) => boolean;
}

/**
 * Lets the app open in its newest version. The phone opens it from its store, so the first page after a
 * release is an old one. When the new version is ready soon after that and nothing was touched, the page
 * loads anew at once. A return after a long absence counts as such an opening, except on a page whose
 * progress is only in memory. One tab does this once a minute at most, so there is no circle while two
 * servers answer with two versions.
 *
 * It looks for a new version when it starts, because WebKit does not when the app opens again in a browser
 * that still runs, at each return, and now and then.
 */
export function openInNewestVersion(
  history: RouterHistory,
  version: VersionChange,
  page: OpenPage = createOpenPage(),
): void {
  const { now } = page;
  /** When the page was opened, until the Learner touches it. */
  let openedAt = page.hasActed() ? undefined : now();
  let leftAt: number | undefined;

  function changeUntouched(): void {
    const time = now();
    if (!version.isWaiting() || openedAt === undefined || time - openedAt > soon) return;
    if (version.isInUse() || page.holdsText()) return;
    const last = page.lastLoad();
    if (last !== undefined && Math.abs(time - last) < betweenLoads) return;
    if (page.noteLoad(time)) version.change();
  }

  history.subscribe(({ action }) => {
    if (action.type !== "REPLACE") openedAt = undefined;
  });
  page.onTouch(() => {
    openedAt = undefined;
  });
  page.onScroll(() => {
    if (openedAt !== undefined && now() - openedAt > settling) openedAt = undefined;
  });
  page.onSight((isInFront) => {
    if (!isInFront) {
      leftAt ??= now();
      return;
    }
    if (leftAt === undefined) return;
    const absence = now() - leftAt;
    leftAt = undefined;
    if (absence >= longAbsence && !hasProgress(history.location.pathname)) openedAt = now();
    changeUntouched();
    page.look();
  });
  page.onLookTime(() => {
    if (leftAt === undefined) page.look();
  });
  page.onReady(changeUntouched);
  page.look();
}

/** What the page knows of the workers of the browser. */
export interface Workers extends EventTarget {
  readonly controller: (EventTarget & Pick<ServiceWorker, "state">) | null;
}

/** Listens to the browser. */
export function createOpenPage(worker: Workers | undefined = navigator.serviceWorker): OpenPage {
  return {
    hasActed: () => navigator.userActivation?.hasBeenActive ?? false,
    onReady: (tell) => {
      const watch = () => {
        const next = worker?.controller;
        const tellOnceActive = () => {
          if (next?.state !== "activated") return;
          next.removeEventListener("statechange", tellOnceActive);
          tell();
        };
        next?.addEventListener("statechange", tellOnceActive);
        tellOnceActive();
      };
      worker?.addEventListener("controllerchange", watch);
      watch();
    },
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
  };
}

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
