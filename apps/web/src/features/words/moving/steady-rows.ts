import { useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../../../lib/reduced-motion.ts";

/** How long the rows take to make room for an open one, in ms. */
export const OPENING_MS = 300;

/** Lets an element come from `from` to where it is. It does nothing for a Learner who asks for less motion. */
export function slide(element: Element | null, from: Keyframe): void {
  if (prefersReducedMotion()) return;
  element?.animate([from, { transform: "none", clipPath: "inset(0 round 20px)" }].map(only(from)), {
    duration: OPENING_MS,
    easing: "cubic-bezier(0.32, 0.72, 0, 1)",
  });
}

/**
 * Lets the rows of a list make room for the open one. The row `at`, which was tapped, keeps its place under the
 * finger, or moves only as far as it must to be seen whole. All others slide to their new places.
 */
export function useSteadyRows(
  list: RefObject<HTMLElement | null>,
  open: string | undefined,
  at: string | undefined,
): void {
  const places = useRef<ReadonlyMap<Element, number>>(new Map());
  const scrolled = useRef(0);
  const wasOpen = useRef(open);

  useLayoutEffect(() => {
    const scroller = scrollerOf(list.current);
    const note = () => {
      scrolled.current = scroller.scrollTop;
    };
    note();
    const page = scroller === document.scrollingElement ? window : scroller;
    page.addEventListener("scroll", note, { passive: true });
    return () => page.removeEventListener("scroll", note);
  }, [list]);

  useLayoutEffect(() => {
    if (list.current === null) return;
    const scroller = scrollerOf(list.current);
    const parts = partsOf(list.current);
    const placeOf = (part: Element) => part.getBoundingClientRect().top + scroller.scrollTop;
    if (wasOpen.current !== open) {
      const before = (part: Element) => (places.current.get(part) ?? placeOf(part)) - from;
      const from = scrolled.current;
      const row = parts.find((part) => part.getAttribute("data-word") === at);
      if (row !== undefined) {
        const top = before(row);
        const away = open === undefined ? 0 : outOfSight(row, top);
        scroller.scrollTop = placeOf(row) - top + away;
      }
      scrolled.current = scroller.scrollTop;
      for (const part of parts) {
        const by = before(part) - (placeOf(part) - scroller.scrollTop);
        if (Math.abs(by) >= 1) slide(part, { transform: `translateY(${by}px)` });
      }
      wasOpen.current = open;
    }
    places.current = new Map(parts.map((part) => [part, layoutTop(part) + scroller.scrollTop]));
  });
}

/** How far the list must scroll to show the whole row whose top is at `top`. Its top matters most. */
function outOfSight(row: Element, top: number): number {
  const head = document.querySelector('[data-slot="stage-head"]')?.getBoundingClientRect().bottom;
  const foot = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect().top;
  const first = (head ?? 0) + edge;
  const last = (foot ?? window.innerHeight) - edge;
  const bottom = top + row.getBoundingClientRect().height;
  if (bottom > last) return Math.min(bottom - last, top - first);
  return Math.min(top - first, 0);
}

const edge = 12;

/** Where an element stands once it has come to rest, although it may still slide. */
function layoutTop(part: Element): number {
  const { top } = part.getBoundingClientRect();
  const { transform } = getComputedStyle(part);
  return transform === "none" ? top : top - new DOMMatrix(transform).m42;
}

/** The rows, and what stands around their list on the page. */
function partsOf(list: HTMLElement): readonly Element[] {
  const around = [...(list.parentElement?.children ?? [])].filter((part) => part !== list);
  return [...around, ...list.querySelectorAll('[data-slot="word-row"]')];
}

function scrollerOf(list: HTMLElement | null): Element {
  return (
    list?.closest("[data-ride-scroller]") ?? document.scrollingElement ?? document.documentElement
  );
}

/** Keeps of a keyframe only what `from` has too. */
function only(from: Keyframe): (keyframe: Keyframe) => Keyframe {
  return (keyframe) =>
    Object.fromEntries(Object.entries(keyframe).filter(([name]) => Object.hasOwn(from, name)));
}
