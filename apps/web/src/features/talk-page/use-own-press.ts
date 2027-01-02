import { useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from "react";

/** The handlers of an element around buttons. */
export interface OwnPress {
  readonly onPointerDownCapture: (event: PointerEvent) => void;
  /** Whether the click was meant for the screen before this one. Then it reaches nobody. */
  readonly isStray: (event: MouseEvent) => boolean;
}

/**
 * A tap can take its button away, and a talk also goes on by itself when a voice is over. The click of a finger that is
 * still there, the second of two fast taps, and a tap in the first moment of a screen then go to a button that nobody
 * has seen yet. Such a click counts for nobody. Keys and screen readers press without a finger, and always count.
 */
export function useOwnPress(screen: string): OwnPress {
  const pressed = useRef<Element | null>(null);
  const isEarly = useRef(false);
  const cameAt = useRef(0);
  useLayoutEffect(() => {
    cameAt.current = performance.now();
  }, [screen]);
  return {
    onPointerDownCapture({ target, timeStamp }) {
      pressed.current = target instanceof Element ? target.closest("button") : null;
      isEarly.current = timeStamp - cameAt.current < timeToSee;
    },
    isStray(event) {
      const isForScreenBefore = isEarly.current || pressed.current?.isConnected === false;
      pressed.current = null;
      isEarly.current = false;
      if (event.detail === 0 || !isForScreenBefore) return false;
      event.preventDefault();
      event.stopPropagation();
      return true;
    },
  };
}

const timeToSee = 300;
