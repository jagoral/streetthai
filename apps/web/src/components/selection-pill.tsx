import { useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { isRendered } from "../lib/is-rendered.ts";
import { prefersReducedMotion } from "../lib/reduced-motion.ts";
import { travelSpring, travelStretch } from "../lib/travel.ts";
import { useLiveStyle } from "../lib/use-live-style.ts";
import { cn } from "../lib/utils.ts";

export interface SelectionPillProps {
  /** The place of the chosen option, from 0. */
  current: number;
  /** How many options there are, all equally wide and without a gap. */
  count: number;
  /** The fill of the pill. */
  className: string;
}

/**
 * The pill behind the chosen option of a switch. It flows to the next one on the spring of the phone's
 * tab bar, and stretches with its speed. Put it first in a `relative` row of equal options, which stand
 * over it.
 */
export function SelectionPill({ current, count, className }: SelectionPillProps) {
  const [start] = useState(current);
  const slider = useRef<HTMLSpanElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const position = useSpring(start, travelSpring);
  const stretch = useTransform(useVelocity(position), travelStretch);
  useLiveStyle(slider, position, slide);
  useLiveStyle(pill, stretch, squash);

  useEffect(() => {
    if (prefersReducedMotion() || !isRendered(slider.current)) position.jump(current);
    else position.set(current);
  }, [current, position]);

  return (
    <span
      ref={slider}
      aria-hidden="true"
      data-selection-pill=""
      style={{ width: `${100 / count}%`, transform: `translateX(${start * 100}%)` }}
      className="pointer-events-none absolute inset-y-0 left-0"
    >
      <span
        ref={pill}
        className={cn("absolute inset-0 rounded-full forced-colors:outline-2", className)}
      />
    </span>
  );
}

function slide(element: HTMLElement, slot: number): void {
  element.style.transform = `translateX(${slot * 100}%)`;
}

function squash(element: HTMLElement, amount: number): void {
  element.style.transform = `scale(${1 + amount}, ${1 - amount / 2})`;
}
