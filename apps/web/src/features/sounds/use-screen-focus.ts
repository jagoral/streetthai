import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Gives the focus to the title when the page opens, and when the word that had it goes away with its
 * screen. With `takesLost` the title of a new screen also takes a focus that is nowhere, as on a desktop,
 * where the title before it had it. Returns the `ref` of the title.
 */
export function useScreenFocus(
  page: RefObject<HTMLElement | null>,
  screen: number,
  isSettled: boolean,
  takesLost = false,
): RefObject<HTMLHeadingElement | null> {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (isSettled) heading.current?.focus({ preventScroll: true });
  }, [isSettled]);
  const shown = useRef(screen);
  useLayoutEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    const { activeElement, body } = document;
    const closed = activeElement?.closest("[data-screen][inert]") ?? null;
    const isLost = activeElement === null || activeElement === body;
    if (page.current?.contains(closed) === true || (takesLost && isLost)) {
      heading.current?.focus({ preventScroll: true });
    }
  }, [page, screen, takesLost]);
  return heading;
}
