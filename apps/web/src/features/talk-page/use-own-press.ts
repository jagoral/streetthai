import { useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import type { TalkClock } from "../daily-talk/talk-clock.ts";

/** The handlers of an element around buttons. */
export interface OwnPress {
  readonly onPointerDownCapture: (event: PointerEvent) => void;
  /** Whether the click was meant for the screen before this one. Then it reaches nobody. */
  readonly isStray: (event: MouseEvent) => boolean;
}

/**
 * A tap can take its button away, and a talk also goes on by itself when a voice is over. The click of a finger that is
 * still there, the second of two fast taps, and a tap in the first moment of a screen then go to a button that nobody
 * has seen yet. Such a click counts for nobody. Keys and screen readers press without a finger, and always count, and
 * so do the buttons in the bar, which stay where they are. Without a `screen` nothing new to press has come.
 */
export function useOwnPress(screen: string | undefined, clock: TalkClock): OwnPress {
  const pressed = useRef<Element | null>(null);
  const isEarly = useRef(false);
  const cameAt = useRef(-Infinity);
  useLayoutEffect(() => {
    if (screen === undefined) return;
    cameAt.current = clock.now();
  }, [clock, screen]);

  return {
    onPointerDownCapture({ target }) {
      pressed.current = target instanceof Element ? target.closest("button") : null;
      isEarly.current = !isOnBar(target) && clock.now() - cameAt.current < timeToSee;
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

function isOnBar(target: EventTarget): boolean {
  return target instanceof Element && target.closest('[data-slot="talk-bar"]') !== null;
}

/** In ms. Nobody has seen a screen before that, so nobody can mean it. */
export const timeToSee = 300;
