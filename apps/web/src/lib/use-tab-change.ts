import { useLayoutEffect, useRef, type RefObject } from "react";
import { browserHasShown, movesOnPhone } from "./screen-change.ts";

/**
 * Lets the screen of a tab come in from the side of its tab, on a phone. It moves the live page and not a
 * view transition, which would turn the glass of the tab bar and its travelling lens into pictures. The
 * first tab that shows does not move, because a sliding screen or a new page brings it.
 */
export function useTabChange(screen: RefObject<HTMLElement | null>, tab: number): void {
  const last = useRef(tab);
  useLayoutEffect(() => {
    const side = Math.sign(tab - last.current);
    last.current = tab;
    if (side === 0 || browserHasShown() || !movesOnPhone()) return;
    screen.current?.animate([{ opacity: 0.4, transform: `translateX(${side * shift}px)` }, {}], {
      duration: 200,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
    });
  }, [screen, tab]);
}

/** In px. */
const shift = 16;
