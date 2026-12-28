import { useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";

export interface LineInSightOptions {
  /** The list whose children are the lines. */
  readonly list: RefObject<HTMLElement | null>;
  /** The line that is said. */
  readonly at: number;
  readonly isSounding: boolean;
}

/**
 * While an order is said on a phone, brings each line into sight when the bar at the foot or the top edge covers it,
 * with one movement for each line. Once somebody scrolls, the page is theirs until the order ends.
 */
export function useLineInSight({ list, at, isSounding }: LineInSightOptions): void {
  const place = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!isSounding) place.current = undefined;
  }, [isSounding]);

  useEffect(() => {
    const line = list.current?.children[at];
    if (!isSounding || line === undefined) return;
    if (place.current !== undefined && Math.abs(window.scrollY - place.current) > 2) return;
    const { top, bottom } = line.getBoundingClientRect();
    const foot =
      document.querySelector(footSelector)?.getBoundingClientRect().top ?? window.innerHeight;
    const isCovered = bottom > foot;
    const move = top < 0 ? top - room : isCovered ? Math.min(bottom + room - foot, top - room) : 0;
    const most = document.documentElement.scrollHeight - window.innerHeight;
    place.current = Math.min(most, Math.max(0, window.scrollY + move));
    if (move !== 0)
      window.scrollTo({
        top: place.current,
        behavior: prefersReducedMotion() ? "instant" : "smooth",
      });
  }, [at, isSounding, list]);
}

const footSelector = 'main [data-slot="screen-footer"]';
/** The space over and under a line that was brought into sight, in px. */
const room = 16;
