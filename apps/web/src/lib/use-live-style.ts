import type { MotionValue } from "motion/react";
import { useEffect, type RefObject } from "react";

/**
 * Writes a motion value to an element on every frame it changes, without a React render and without
 * Motion's component runtime. `paint` must be a module-level function.
 */
export function useLiveStyle(
  ref: RefObject<HTMLElement | null>,
  value: MotionValue<number>,
  paint: (element: HTMLElement, latest: number) => void,
): void {
  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    paint(element, value.get());
    return value.on("change", (latest) => paint(element, latest));
  }, [paint, ref, value]);
}
