import type { PhraseCard } from "@streetthai/content";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";

export interface PhraseSwipeProps {
  previous: PhraseCard | undefined;
  next: PhraseCard | undefined;
  onOpen: (card: PhraseCard) => void;
  /** Draws a neighbour while it slides in. */
  drawn: (card: PhraseCard) => ReactNode;
  children: ReactNode;
}

/** Slides from one phrase to the next under a finger, while Play below stays in its place. */
export function PhraseSwipe({ previous, next, onOpen, drawn, children }: PhraseSwipeProps) {
  const track = useRef<HTMLDivElement>(null);
  const start = useRef<Start | undefined>(undefined);

  function move(x: number) {
    if (track.current !== null) track.current.style.transform = `translateX(${x}px)`;
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    const onBall =
      event.target instanceof Element && event.target.closest('[data-slot="ball-handle"]');
    if (!event.isPrimary || onBall) return;
    start.current = {
      x: event.clientX,
      y: event.clientY,
      last: event.clientX,
      at: event.timeStamp,
      speed: 0,
      swipes: false,
    };
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
    const from = start.current;
    if (from === undefined) return;
    const by = event.clientX - from.x;
    if (!from.swipes) {
      if (Math.abs(by) < 10 || Math.abs(by) < Math.abs(event.clientY - from.y)) return;
      from.swipes = true;
      from.x = event.clientX;
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    const passed = Math.max(1, event.timeStamp - from.at);
    from.speed = (event.clientX - from.last) / passed;
    from.last = event.clientX;
    from.at = event.timeStamp;
    const wall = by > 0 ? previous === undefined : next === undefined;
    move(wall ? by * 0.2 : by);
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const from = start.current;
    start.current = undefined;
    const element = track.current;
    if (from?.swipes !== true || element === null) return;
    const by = event.clientX - from.x;
    const width = element.clientWidth;
    const target = by > 0 ? previous : next;
    const far = Math.abs(by) > width * 0.35 || (Math.abs(from.speed) > 0.35 && from.speed * by > 0);
    const opens = target !== undefined && far && event.type === "pointerup";
    const to = opens ? Math.sign(by) * width : 0;
    const now = getComputedStyle(element).transform;
    move(to);
    const slide = element.animate([{ transform: now }, { transform: `translateX(${to}px)` }], {
      duration: prefersReducedMotion() ? 0 : 280,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
    });
    if (opens) void slide.finished.then(() => onOpen(target));
  }

  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <div
        ref={track}
        onPointerDown={begin}
        onPointerMove={follow}
        onPointerUp={finish}
        onPointerCancel={finish}
        className="relative flex flex-1 touch-pan-y flex-col"
      >
        {previous !== undefined && (
          <div inert className="absolute inset-y-0 right-full flex w-full flex-col">
            {drawn(previous)}
          </div>
        )}
        {children}
        {next !== undefined && (
          <div inert className="absolute inset-y-0 left-full flex w-full flex-col">
            {drawn(next)}
          </div>
        )}
      </div>
    </div>
  );
}

interface Start {
  x: number;
  readonly y: number;
  last: number;
  at: number;
  speed: number;
  swipes: boolean;
}
