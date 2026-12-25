import { useCallback, type MouseEvent, type RefCallback } from "react";
import { isPlainClick } from "../stage/list-stage.tsx";

/** Remembers which controls opened the screens on the way here, so going back can focus them again. */
export interface FocusReturn {
  /** Call it when the control called `name` opens a screen. */
  opened(name: string): void;
  /**
   * Focuses `element` when it opened a screen under `name`, once, without scrolling. It also forgets
   * the controls of the screens that were opened from there.
   */
  returnFocus(name: string, element: HTMLElement | null): void;
  /**
   * Focuses `element` when the last control of `list` that opened a screen is gone, as a phrase that was
   * removed there. Call it after the controls that are still in the list could take the focus.
   */
  returnElsewhere(list: string, element: HTMLElement | null): void;
  /**
   * Call it when the Learner goes back to `list` from another entry than the one they opened, as after the
   * last phrase of a Topic. The control of `id` then takes the focus and stands in sight.
   */
  leftFrom(list: string, id: string): void;
  /** Forgets every control, when the Learner goes to Home instead of back. */
  forget(): void;
}

/** The name of a control of `list`, which is its own also when another list shows the same phrase. */
export function openerIn(list: string, id: string): string {
  return `${list}:${id}`;
}

export function createFocusReturn(): FocusReturn {
  let openers: readonly string[] = [];
  let last: string | undefined;
  function focusAt(index: number, element: HTMLElement | null) {
    if (element === null || index < 0) return;
    openers = openers.slice(0, index);
    element.focus({ preventScroll: true });
  }

  return {
    opened(name) {
      openers = [...openers, name];
    },
    returnFocus(name, element) {
      focusAt(openers.lastIndexOf(name), element);
      if (element === null || name !== last) return;
      last = undefined;
      element.scrollIntoView({ block: "center", behavior: "instant" });
    },
    returnElsewhere(list, element) {
      const index = openers.findLastIndex((name) => name.startsWith(openerIn(list, "")));
      focusAt(index, element);
    },
    leftFrom(list, id) {
      last = openerIn(list, id);
      openers = [...openers.filter((name) => !name.startsWith(openerIn(list, ""))), last];
    },
    forget() {
      openers = [];
      last = undefined;
    },
  };
}

/** What a link needs to take the focus back when the Learner returns from the screen it opened. */
export interface Opener {
  readonly ref: RefCallback<HTMLElement>;
  /** A click that opens a new tab does not count, because the Learner stays here. */
  readonly onClick: (event: MouseEvent) => void;
}

/**
 * Names a link that opens a screen. The `ref` stays the same between renders, so a screen that renders
 * again before the next one opens does not take the focus back too early.
 */
export function useOpener(focusReturn: FocusReturn, name: string): Opener {
  const ref = useCallback(
    (element: HTMLElement | null) => focusReturn.returnFocus(name, element),
    [focusReturn, name],
  );
  return {
    ref,
    onClick: (event) => {
      if (isPlainClick(event)) focusReturn.opened(name);
    },
  };
}
