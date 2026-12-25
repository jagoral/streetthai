import type { RouterHistory } from "@tanstack/react-router";
import { screenChangeTypes } from "./screen-change.ts";

/** What the change of versions asks of the app and the browser. */
export interface Surroundings {
  /** Tells when a new version has taken over from the one that is open, before the files of that one go. */
  readonly onTakeover: (tell: () => void) => void;
  /** Whether a clip sounds or a window is open, which a full load would end. */
  readonly isBusy: () => boolean;
  /** Tells when a file of the open version could not be loaded, because the new one replaced it. */
  readonly onFileGone: (tell: () => void) => void;
  readonly reload: () => void;
}

/**
 * Changes to a new version of the app at a calm moment. Once a new version has taken over, the next move to
 * another page loads that page anew, from the new version. The address has changed by then, so a tap, the
 * way back and the way forward all land where they lead, with their history. A file of the open version that
 * is gone brings the change at once, because the page needs it to go on.
 */
export function changeVersionCalmly(history: RouterHistory, surroundings: Surroundings): void {
  let isWaiting = false;
  let from = history.location.pathname;

  /** The history writes the address a moment after it tells of a move, and a reload must not overtake it. */
  function change(): void {
    history.flush();
    surroundings.reload();
  }

  history.subscribe(({ location, action }) => {
    const to = location.pathname;
    const isArrowBack = action.type === "PUSH" && goesUp(from, to);
    const isCalm = to !== from && !isArrowBack && !isTied(from, to) && !surroundings.isBusy();
    from = to;
    if (isWaiting && isCalm) change();
  });
  surroundings.onFileGone(() => {
    if (isWaiting) change();
  });
  surroundings.onTakeover(() => {
    isWaiting = true;
  });
}

/** Listens to the browser. The first version that takes over an open page is the one the page came with. */
export function createSurroundings(isBusy: () => boolean): Surroundings {
  return {
    isBusy,
    onTakeover: (tell) => {
      const worker = navigator.serviceWorker;
      if (worker === undefined) return;
      let isFirst = worker.controller === null;
      worker.addEventListener("controllerchange", () => {
        if (!isFirst) tell();
        isFirst = false;
      });
    },
    onFileGone: (tell) => window.addEventListener("vite:preloadError", tell),
    reload: () => window.location.reload(),
  };
}

/** A Back arrow leads up to a list, whose place is only in memory. The browser's own way back stores it. */
function goesUp(from: string, to: string): boolean {
  const types = screenChangeTypes(from, to);
  return types !== false && types.includes("pop");
}

/**
 * Moves that a full load would spoil. The tap that opens the first conversation or the next phrase also
 * starts a sound, and Home learns only from memory how the Learner left the conversation.
 */
function isTied(from: string, to: string): boolean {
  return (
    from === "/hello" ||
    to === "/hello" ||
    (from.startsWith("/phrases/") && to.startsWith("/phrases/"))
  );
}
