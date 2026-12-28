import { useCallback, useState, type RefCallback, type RefObject } from "react";

export interface MeasuredBar {
  /** Goes on the content of the bar. */
  readonly bar: RefCallback<HTMLElement>;
  readonly joinsPage: boolean;
}

/**
 * Whether the bar at the bottom of a phone should stand at the end of the page instead of staying in view: when it
 * would take half of the window, as with large text, or when the words of a button in it need a second line. `label` holds
 * these words where the button has more than them.
 */
export function useBarJoinsPage(label?: RefObject<HTMLElement | null>): MeasuredBar {
  const [joinsPage, setJoinsPage] = useState(false);

  const bar = useCallback(
    (element: HTMLElement | null) => {
      if (element === null) return;
      const measure = () => {
        const header = element.closest("main")?.querySelector("header");
        const bars =
          element.getBoundingClientRect().height + (header?.getBoundingClientRect().height ?? 0);
        const words =
          label === undefined ? [...element.querySelectorAll("button")] : [label.current];
        setJoinsPage(
          words.some(needsTwoLines) || window.innerHeight - bars < window.innerHeight / 2,
        );
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      window.addEventListener("resize", measure);
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", measure);
      };
    },
    [label],
  );

  return { bar, joinsPage };
}

function needsTwoLines(words: Element | null): boolean {
  if (words === null) return false;
  const range = document.createRange();
  range.selectNodeContents(words);
  return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1;
}
