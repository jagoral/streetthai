import type { RouterHistory } from "@tanstack/react-router";
import { isTab } from "./screen-change.ts";

/** What the change of versions asks of the app and the browser. */
export interface Surroundings {
  /** Tells when a new version has taken over from the one that is open, before the files of that one go. */
  readonly onTakeover: (tell: () => void) => void;
  /** Tells when a file of the open version could not be loaded, because the new one replaced it. */
  readonly onFileGone: (tell: () => void) => void;
  readonly isSounding: () => boolean;
  /** Whether a window is open, such as the checkout, which a full load would close. */
  readonly isWindowOpen: () => boolean;
  /** Whether the Learner is in a text field, whose text a full load would lose. */
  readonly isTyping: () => boolean;
  readonly reload: () => void;
}

/**
 * Changes to a new version of the app at a calm moment. Once a new version has taken over, the next tap from
 * one tab to another loads that tab anew, from the new version. Every other move leaves something that is
 * only in memory: the place in a list, the sound that a click asked for, how the first conversation ended.
 *
 * A file of the open version that is gone brings the change at once, because the page needs it to go on. An
 * open window and a text field hold that back, unless the Learner has moved on under the window.
 */
export function changeVersionCalmly(history: RouterHistory, surroundings: Surroundings): void {
  const { isSounding, isWindowOpen, isTyping } = surroundings;
  let isWaiting = false;
  let hasMovedOn = false;
  let from = history.location.pathname;

  /** The history writes the address a moment after it tells of a move, and a reload must not overtake it. */
  function change(): void {
    history.flush();
    surroundings.reload();
  }

  history.subscribe(({ location }) => {
    const to = location.pathname;
    if (to === from) return;
    const isCalm = isTab(from) && isTab(to) && !isSounding() && !isWindowOpen();
    hasMovedOn = isWindowOpen() || isTyping();
    from = to;
    if (isWaiting && isCalm) change();
  });
  surroundings.onFileGone(() => {
    if (isWaiting && (hasMovedOn || !(isWindowOpen() || isTyping()))) change();
  });
  surroundings.onTakeover(() => {
    isWaiting = true;
  });
}

/** Listens to the browser. The first version that takes over an open page is the one the page came with. */
export function createSurroundings(isSounding: () => boolean): Surroundings {
  return {
    isSounding,
    isWindowOpen: () => document.querySelector("[role=dialog]") !== null,
    isTyping: () => document.activeElement?.matches("input, textarea") === true,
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
