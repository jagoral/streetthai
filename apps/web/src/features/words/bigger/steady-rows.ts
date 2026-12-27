import { useLayoutEffect, useRef, type RefObject } from "react";

const slideFor = 340;
const slideCurve = "cubic-bezier(0.32, 0.72, 0, 1)";

/**
 * Lets the rows make room for the open one. The row under the finger keeps its place, or moves only as far
 * as it must to be seen whole, and all others slide to their new places.
 */
export function useSteadyRows(
  list: RefObject<HTMLElement | null>,
  open: string | undefined,
  anchor: string | undefined,
) {
  const places = useRef<ReadonlyMap<Element, number>>(new Map());
  const scrolled = useRef(0);
  const wasOpen = useRef(open);

  useLayoutEffect(() => {
    const target = scrollerOf(list.current);
    const note = () => {
      scrolled.current = topOf(target);
    };
    note();
    const heard = target === document.scrollingElement ? window : target;
    heard.addEventListener("scroll", note, { passive: true });
    return () => heard.removeEventListener("scroll", note);
  }, [list]);

  useLayoutEffect(() => {
    const element = list.current;
    if (element === null) return;
    const target = scrollerOf(element);
    const parts = partsOf(element);
    const place = (part: Element) => part.getBoundingClientRect().top + topOf(target);
    if (wasOpen.current !== open) {
      const before = places.current;
      const from = scrolled.current;
      const row = parts.find((part) => part.getAttribute("data-word") === anchor);
      let to = from;
      if (row !== undefined) {
        to = from + place(row) - (before.get(row) ?? place(row));
        if (open !== undefined) to += outOfSight(row, place(row) - to);
      }
      target.scrollTop = to;
      const moved = topOf(target);
      scrolled.current = moved;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        for (const part of parts) {
          const by = (before.get(part) ?? place(part)) - from - (place(part) - moved);
          if (Math.abs(by) < 1) continue;
          part.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], {
            duration: slideFor,
            easing: slideCurve,
          });
        }
      }
      wasOpen.current = open;
    }
    places.current = new Map(parts.map((part) => [part, place(part)]));
  });
}

function outOfSight(row: Element, top: number): number {
  const foot = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect().top;
  const head = document.querySelector('[data-slot="stage-head"]')?.getBoundingClientRect().bottom;
  const [first, last] = [
    (head ?? 0) + 8,
    (foot ?? window.innerHeight) - (head === undefined ? 8 : 40),
  ];
  const bottom = top + row.getBoundingClientRect().height;
  if (bottom > last) return Math.min(bottom - last, top - first);
  return top < first ? top - first : 0;
}

function partsOf(list: HTMLElement): Element[] {
  const page = list.parentElement;
  const around = page === null ? [] : [...page.children].filter((part) => part !== list);
  return [...around, ...list.querySelectorAll('[data-slot="word-row"]')];
}

function scrollerOf(list: HTMLElement | null): Element {
  return (
    list?.closest("[data-ride-scroller]") ?? document.scrollingElement ?? document.documentElement
  );
}

function topOf(target: Element): number {
  return target.scrollTop;
}
