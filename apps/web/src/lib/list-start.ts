import { useRouter } from "@tanstack/react-router";
import { useLayoutEffect, useRef, type RefObject } from "react";

/** Where a list began on its page, and how far the page was scrolled, when the Learner left it. */
export interface ListStart {
  readonly start: number;
  readonly scroll: number;
}

/**
 * Keeps the rows of the page called `name` at their place on the screen when the Learner comes back and what
 * stands over the list is taller or lower than before. Put the `ref` on an element that moves with the list.
 * It works after a reload too, and moves nothing when the page did not come back to the place it was left at.
 */
export function useListStart<Kind extends HTMLElement>(name: string): RefObject<Kind | null> {
  const mark = useRef<Kind>(null);
  const router = useRouter();
  useLayoutEffect(() => {
    const element = mark.current;
    if (element === null) return;
    const startNow = () => element.getBoundingClientRect().top + window.scrollY;
    const left = readStart(name);
    const stop = router.subscribe("onRendered", () => {
      stop();
      if (left === undefined || left.scroll === 0) return;
      const end = document.documentElement.scrollHeight - window.innerHeight;
      if (Math.abs(window.scrollY - Math.min(left.scroll, end)) > 1) return;
      window.scrollTo({ top: left.scroll + startNow() - left.start, behavior: "instant" });
    });
    return () => {
      stop();
      keepStart(name, { start: startNow(), scroll: window.scrollY });
    };
  }, [name, router]);
  return mark;
}

/** Call it when the Learner is brought to another row than the one they left from. That row then stays put. */
export function forgetListStart(name: string) {
  try {
    window.sessionStorage.removeItem(keyOf(name));
  } catch {
    return;
  }
}

const keyOf = (name: string) => `streetthai.list-start.v1:${name}`;

function readStart(name: string): ListStart | undefined {
  try {
    const [start, scroll] = (window.sessionStorage.getItem(keyOf(name)) ?? "")
      .split(" ")
      .map(Number);
    return start === undefined || scroll === undefined || Number.isNaN(start + scroll)
      ? undefined
      : { start, scroll };
  } catch {
    return undefined;
  }
}

function keepStart(name: string, { start, scroll }: ListStart) {
  try {
    window.sessionStorage.setItem(keyOf(name), `${start} ${scroll}`);
  } catch {
    return;
  }
}
