import { useCallback, type RefCallback } from "react";
import type { FocusReturn } from "./focus-return.ts";

/** What a link needs to take the focus back when the Learner returns from the screen it opened. */
export interface Opener {
  readonly ref: RefCallback<HTMLElement>;
  readonly onClick: () => void;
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
  return { ref, onClick: () => focusReturn.opened(name) };
}
