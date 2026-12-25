import { useCallback, type MouseEvent, type RefCallback } from "react";
import { isPlainClick } from "../stage/list-stage.tsx";

/** Remembers which controls opened the screens on the way here, so going back can focus them again. */
export interface FocusReturn {
  /**
   * Call it when the control called `name` opens a screen. `leadsTo` is the name of the entry that opens,
   * when the control is not the one of that entry, as Start.
   */
  opened(name: string, leadsTo?: string): void;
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
  /**
   * Call it when the Learner is at the entry `id`, which a control of `list` may have opened. Once they have
   * moved on from the entry that it opened, the control of `id` takes the focus in its place and stands in
   * sight. Returns whether they have moved on.
   */
  follow(list: string, id: string): boolean;
  /** Forgets every control, or those of `list`, when the Learner opens a screen instead of going back to it. */
  forget(list?: string): void;
}

/** The name of a control of `list`, which is its own also when another list shows the same phrase. */
export function openerIn(list: string, id: string): string {
  return `${list}:${id}`;
}

interface Opening {
  /** The control that takes the focus on the way back. */
  readonly name: string;
  readonly leadsTo: string;
  /** The control that opened the screen, once the Learner has moved on from what it opened. */
  readonly origin?: Opening;
}

export function createFocusReturn(): FocusReturn {
  let openers: readonly Opening[] = [];
  let last: string | undefined;
  function focusAt(index: number, element: HTMLElement | null) {
    if (element === null || index < 0) return;
    openers = openers.slice(0, index);
    element.focus({ preventScroll: true });
  }

  return {
    opened(name, leadsTo = name) {
      openers = [...openers, { name, leadsTo }];
    },
    returnFocus(name, element) {
      focusAt(
        openers.findLastIndex((opener) => opener.name === name),
        element,
      );
      if (element === null || name !== last) return;
      last = undefined;
      showInMiddle(element);
      requestAnimationFrame(() => {
        if (document.activeElement === element) showInMiddle(element);
      });
    },
    returnElsewhere(list, element) {
      const index = openers.findLastIndex(({ name }) => isIn(list, name));
      focusAt(index, element);
    },
    leftFrom(list, id) {
      const name = openerIn(list, id);
      last = name;
      openers = [...openers.filter((opener) => !isIn(list, opener.name)), { name, leadsTo: name }];
    },
    follow(list, id) {
      const index = openers.findLastIndex(({ name }) => isIn(list, name));
      const opener = openers[index];
      if (opener === undefined) return false;
      const { origin = opener } = opener;
      const name = openerIn(list, id);
      const hasMoved = origin.leadsTo !== name;
      openers = openers.with(index, hasMoved ? { name, leadsTo: name, origin } : origin);
      if (hasMoved) last = name;
      else if (last !== undefined && isIn(list, last)) last = undefined;
      return hasMoved;
    },
    forget(list) {
      if (list === undefined) {
        openers = [];
        last = undefined;
        return;
      }
      openers = openers.filter(({ name }) => !isIn(list, name));
      if (last !== undefined && isIn(list, last)) last = undefined;
    },
  };
}

/** The router puts back the scroll of a page after its controls took the focus, so this is called again then. */
function showInMiddle(element: HTMLElement): void {
  element.scrollIntoView({ block: "center", behavior: "instant" });
}

function isIn(list: string, name: string): boolean {
  return name.startsWith(openerIn(list, ""));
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
export function useOpener(focusReturn: FocusReturn, name: string, leadsTo?: string): Opener {
  const ref = useCallback(
    (element: HTMLElement | null) => focusReturn.returnFocus(name, element),
    [focusReturn, name],
  );
  return {
    ref,
    onClick: (event) => {
      if (isPlainClick(event)) focusReturn.opened(name, leadsTo);
    },
  };
}
