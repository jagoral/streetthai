import { useCallback, useEffect, useRef, type RefObject } from "react";

/**
 * Moves the focus to the first words of each new `screen` inside `place`: at once, or when the page calls `focus`
 * because a voice came first. Whoever uses a button or a sheet keeps the focus there.
 */
export function useScreenFocus(
  place: RefObject<HTMLDivElement | null>,
  screen: string,
  isAtOnce: boolean,
): ScreenFocus {
  const done = useRef<string>(undefined);
  const focusWords = useCallback(() => {
    const middle = place.current?.querySelector('[data-slot="talk-middle"]');
    const isUsed = document.activeElement?.closest('button, input, [role="dialog"]') != null;
    if (isUsed || middle == null) return;
    const first =
      middle.querySelector('[data-slot="speaker-card"]') ?? middle.querySelector('[tabindex="-1"]');
    if (first instanceof HTMLElement) first.focus({ preventScroll: true });
  }, [place]);
  const focus = useCallback(() => {
    if (done.current === screen) return;
    done.current = screen;
    focusWords();
  }, [focusWords, screen]);
  useEffect(() => {
    if (isAtOnce) focus();
  }, [focus, isAtOnce]);
  return { focus, focusWords };
}

export interface ScreenFocus {
  readonly focus: () => void;
  readonly focusWords: () => void;
}
