import { useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "./reduced-motion.ts";

/**
 * Lets the elements that match `selector` glide to their new places. Call the returned function just before
 * the change: each element starts from where it stands on the screen at that moment, also in the middle of
 * a glide. Elements are matched by their order.
 */
export function useGlide(stage: RefObject<HTMLElement | null>, selector: string): () => void {
  const from = useRef<readonly DOMRect[]>([]);

  useLayoutEffect(() => {
    const starts = from.current;
    from.current = [];
    for (const [index, element] of partsOf(stage.current, selector).entries()) {
      const start = starts[index];
      if (start !== undefined) glideFrom(element, start);
    }
  });

  return () => {
    if (prefersReducedMotion()) return;
    from.current = partsOf(stage.current, selector).map((element) =>
      element.getBoundingClientRect(),
    );
  };
}

function partsOf(stage: HTMLElement | null, selector: string): readonly Element[] {
  return [...(stage?.querySelectorAll(selector) ?? [])];
}

function glideFrom(element: Element, start: DOMRect): void {
  for (const running of element.getAnimations()) running.cancel();
  const { left, top, width } = element.getBoundingClientRect();
  const [x, y, scale] = [start.left - left, start.top - top, start.width / width];
  if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5 && Math.abs(scale - 1) < 0.005) return;
  element.animate(
    { transform: [`translate(${x}px, ${y}px) scale(${scale})`, "none"], transformOrigin: "0 0" },
    { duration: glideTime, easing: springEasing },
  );
}

const glideTime = 480;

/** A spring that never swings over, with a response of 0.36 s, as steps of a CSS easing. */
const springEasing = springSteps(0.36);

function springSteps(response: number): string {
  const speed = (2 * Math.PI) / response;
  const steps = Array.from({ length: 25 }, (_step, index) => {
    const time = ((index / 24) * glideTime) / 1000;
    return 1 - (1 + speed * time) * Math.exp(-speed * time);
  });
  const end = steps.at(-1) ?? 1;
  return `linear(${steps.map((step) => (step / end).toFixed(4)).join(", ")})`;
}
