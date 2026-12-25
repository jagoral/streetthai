import { useEffect, useRef, type RefObject } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { SoundsRun } from "./sounds-run.ts";

/**
 * On a screen too low for all words, scrolls the one that is said, or comes next, clear of the player. When
 * the first two have room together, both come into sight at once, so that nothing scrolls between them. In
 * the time to repeat a word, the next one comes into sight at once if this one can stay there too. It
 * goes back to the top with every new screen, and at the end when a clip failed, because the top says so.
 */
export function useWordInSight(
  page: RefObject<HTMLElement | null>,
  { screen, saying, turn, hasFailed }: SoundsRun,
  motion: RideMotion,
): void {
  const shown = useRef(screen);
  const word = saying?.word;
  const kind = saying?.kind;
  const isToRepeat = saying?.part === "repeat";
  useEffect(() => {
    const behavior = motion.reduced() ? "auto" : "smooth";
    if (shown.current !== screen) {
      shown.current = screen;
      window.scrollTo({ top: 0, behavior });
    }
    if (word === undefined) {
      if (hasFailed) window.scrollTo({ top: 0, behavior });
      return;
    }
    const words = page.current?.querySelectorAll(`[data-screen="${screen}"] [data-word]`);
    const [said, next] = [words?.[word], words?.[word + 1]];
    const isPair = kind === "list" && (word === 0 || isToRepeat) && hasRoomFor(said, next);
    (isPair ? next : said)?.scrollIntoView({ block: "nearest", behavior });
  }, [hasFailed, isToRepeat, kind, motion, page, screen, turn, word]);
}

function hasRoomFor(first: Element | undefined, second: Element | undefined): boolean {
  if (first === undefined || second === undefined) return false;
  const player = Number.parseFloat(document.documentElement.style.scrollPaddingBottom) || 0;
  const height = second.getBoundingClientRect().bottom - first.getBoundingClientRect().top;
  return height <= window.innerHeight - player;
}
