import { useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../../../lib/reduced-motion.ts";

/** How long the rows take to make room for an open one, in ms. */
export const OPENING_MS = 300;

/** Lets an element come from `from` to where it is. It does nothing for a Learner who asks for less motion. */
export function slide(element: Element | null, from: SlideStart, to: SlideStart = rest): void {
  if (prefersReducedMotion()) return;
  element?.animate([from, to], {
    duration: OPENING_MS,
    easing: "cubic-bezier(0.32, 0.72, 0, 1)",
  });
}

type SlideStart = { readonly transform: string } | { readonly clipPath: string };

const rest: SlideStart = { transform: "none" };

/**
 * Lets the rows of a list make room for the open one. The row `at` that was tapped, or else the one that
 * closes, keeps its place under the finger, or moves only as far as it must to be seen whole. All others
 * slide to their new places. Before a tap, as `isTapped` says, a row opens where it is, and the page does
 * not scroll. The first tap then shows the whole row, also when it stood open already.
 */
export function useSteadyRows(
  list: RefObject<HTMLElement | null>,
  open: string | undefined,
  at: string | undefined,
  isTapped = true,
): void {
  const places = useRef<ReadonlyMap<Element, number>>(new Map());
  const scrolled = useRef(0);
  const wasOpen = useRef(open);
  const wasTapped = useRef(isTapped);

  useLayoutEffect(() => {
    const scroller = scrollerOf(list.current);
    const note = () => {
      scrolled.current = scroller.scrollTop;
    };
    note();
    const page = scroller === document.scrollingElement ? window : scroller;
    const rows = list.current;
    page.addEventListener("scroll", note, { passive: true });
    rows?.addEventListener("click", note, { capture: true });
    return () => {
      page.removeEventListener("scroll", note);
      rows?.removeEventListener("click", note, { capture: true });
    };
  }, [list]);

  useLayoutEffect(() => {
    if (list.current === null) return;
    const scroller = scrollerOf(list.current);
    const parts = partsOf(list.current);
    const placeOf = (part: Element) => part.getBoundingClientRect().top + scroller.scrollTop;
    if (isTapped && (wasOpen.current !== open || !wasTapped.current)) {
      const before = (part: Element) => (places.current.get(part) ?? placeOf(part)) - from;
      const from = scrolled.current;
      const row = parts.find((part) => part.getAttribute("data-word") === (at ?? wasOpen.current));
      if (row !== undefined) {
        const top = before(row);
        const away =
          open === undefined ? 0 : outOfSight(row, top, scroller !== document.scrollingElement);
        scroller.scrollTop = placeOf(row) - top + away;
      }
      scrolled.current = scroller.scrollTop;
      for (const part of parts) {
        const by = before(part) - (placeOf(part) - scroller.scrollTop);
        if (Math.abs(by) >= 1) slide(part, { transform: `translateY(${by}px)` });
      }
    }
    wasOpen.current = open;
    wasTapped.current = isTapped;
    places.current = new Map(parts.map((part) => [part, layoutTop(part) + scroller.scrollTop]));
  });
}

/**
 * Brings a row that is open already to the middle, and then as far as it must go to be seen whole. The router
 * puts back the scroll of a page later, so call it again in the next frame.
 */
export function showOpenRow(row: Element): void {
  row.scrollIntoView({ block: "center", behavior: "instant" });
  const scroller = scrollerOf(row);
  scroller.scrollTop += outOfSight(
    row,
    row.getBoundingClientRect().top,
    scroller !== document.scrollingElement,
  );
}

/** How far the list must scroll to show the whole row whose top is at `top`. Its top matters most. */
function outOfSight(row: Element, top: number, isOnStage: boolean): number {
  const head = document.querySelector('[data-slot="stage-head"]')?.getBoundingClientRect().bottom;
  const foot = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect().top;
  const first = (head ?? 0) + edge;
  const last = (foot ?? window.innerHeight) - (isOnStage ? stageFade : edge);
  const bottom = top + row.getBoundingClientRect().height;
  if (bottom > last) return Math.min(bottom - last, top - first);
  return Math.min(top - first, 0);
}

const edge = 12;
/** How high the rows fade out over the foot of a stage, in px. */
export const stageFade = 40;

/** Where an element stands once it has come to rest, although it may still slide. */
function layoutTop(part: Element): number {
  const { top } = part.getBoundingClientRect();
  const { transform } = getComputedStyle(part);
  return transform === "none" ? top : top - new DOMMatrix(transform).m42;
}

/** The rows and the names of their groups, and what stands around their list on the page. */
function partsOf(list: HTMLElement): readonly Element[] {
  const around = [...(list.parentElement?.children ?? [])].filter((part) => part !== list);
  return [...around, ...list.querySelectorAll('[data-slot="word-row"], [data-slot="word-group"]')];
}

function scrollerOf(list: Element | null): Element {
  return (
    list?.closest("[data-ride-scroller]") ?? document.scrollingElement ?? document.documentElement
  );
}
