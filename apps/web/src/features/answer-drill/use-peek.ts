import { useLayoutEffect, useState, type RefObject } from "react";

export interface RowEdges {
  readonly top: number;
  readonly bottom: number;
}

/**
 * How far a list has to move up, or down when negative, so that the buttons cut through one of its rows. A cut
 * between two rows would make the list look finished. A list that ends above `fold` stays where it is.
 */
export function peekShift(rows: readonly RowEdges[], fold: number): number {
  const last = rows.at(-1);
  if (last === undefined || last.bottom <= fold) return 0;
  const next = rows.find(({ bottom }) => bottom - cutAtLeast > fold);
  if (next === undefined) return last.bottom - cutAtLeast - fold;
  const up = Math.max(0, next.top + shownAtLeast - fold);
  if (up === 0) return 0;
  const above = rows[rows.indexOf(next) - 1];
  const down = above === undefined ? Infinity : fold - (above.bottom - cutAtLeast);
  return up <= down ? up : -down;
}

/**
 * Measures the rows of `list` against the top of the buttons that stand over the end of the page. It rests while
 * the page is scrolled, so that nothing moves under the finger.
 */
export function usePeek(list: RefObject<HTMLElement | null>): number {
  const [shift, setShift] = useState(0);

  useLayoutEffect(() => {
    const element = list.current;
    const footer = document.querySelector('[data-slot="screen-footer"]');
    if (element === null || footer === null) return;
    const measure = () => {
      if (window.scrollY > 0) return;
      const fold = window.innerHeight - footer.getBoundingClientRect().height;
      const rows = [...element.querySelectorAll("li[data-slot]")].map((row) =>
        row.getBoundingClientRect(),
      );
      setShift((now) =>
        peekShift(
          rows.map(({ top, bottom }) => ({ top: top + now, bottom: bottom + now })),
          fold,
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(footer);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [list]);

  return shift;
}

/** What shows of the next row above the fade, in px: the phrase that was said and the top of the answer. */
const shownAtLeast = 56;
/** What the buttons cover of the last row in sight, in px. */
const cutAtLeast = 20;
