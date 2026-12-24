import { toneStrokePoint, type Tone } from "@streetthai/ui";
import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "../lib/reduced-motion.ts";

export interface RingLeanOptions {
  phrase: RefObject<HTMLElement | null>;
  /** The tone of the first syllable. Without one the ring cannot be carried and never leans. */
  tone: Tone | undefined;
}

/**
 * Once on this device, on the first phrase whose ball can be carried, the waiting ring slides a third
 * of the way along its stroke and back. It shows that a finger can take it. Never with reduced motion.
 */
export function useRingLean({ phrase, tone }: RingLeanOptions): void {
  useEffect(() => {
    if (tone === undefined || prefersReducedMotion() || hasLeaned()) return;
    const timer = setTimeout(() => {
      const ring = phrase.current?.querySelector<HTMLElement>('[data-slot="ring"]');
      const stroke = phrase.current?.querySelector('[data-slot="tone-stroke"]');
      if (ring?.offsetParent == null || stroke == null) return;
      rememberLean();
      const { clientWidth: width, clientHeight: height } = stroke;
      const start = toneStrokePoint(tone, 0);
      ring.animate(
        Array.from({ length: steps + 1 }, (_, step) => {
          const { x, y } = toneStrokePoint(tone, Math.sin((Math.PI * step) / steps) / 3);
          return { transform: `translate(${x * width}px, ${(y - start.y) * height}px)` };
        }),
        { duration: leanTime, easing: "ease-in-out" },
      );
    }, leanAfter);
    return () => clearTimeout(timer);
  }, [phrase, tone]);
}

const leanAfter = 900;
const leanTime = 620;
const steps = 24;
const storageKey = "streetthai-ring-leaned";

function hasLeaned(): boolean {
  try {
    return localStorage.getItem(storageKey) !== null;
  } catch {
    return true;
  }
}

function rememberLean(): void {
  try {
    localStorage.setItem(storageKey, "1");
  } catch {
    return;
  }
}
