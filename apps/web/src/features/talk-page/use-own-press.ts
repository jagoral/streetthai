import { useEffect, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { pressHeld } from "../daily-talk/held-press.ts";
import { eachFrame, type TalkClock } from "../daily-talk/talk-clock.ts";

/** The handlers of an element around buttons. */
export interface OwnPress {
  readonly onPointerDownCapture: (event: PointerEvent) => void;
  /** Whether the click was meant for the screen before this one. Then it reaches nobody. */
  readonly isStray: (event: MouseEvent) => boolean;
}

/**
 * A tap can take its button away, and a talk also goes on by itself when a voice is over. The click of a finger that is
 * still there, the second of two fast taps, and a tap in the first moment of a screen then go to a button that nobody
 * has seen yet. Such a click counts for nobody. A finger that stays on "Speak" is no tap, so it counts as soon as it
 * has stayed longer than one. Keys and screen readers press without a finger, and always count, and so do the buttons
 * in the bar, which stay where they are. Without a `screen` nothing new to press has come.
 */
export function useOwnPress(screen: string | undefined, clock: TalkClock): OwnPress {
  const pressed = useRef<Element | null>(null);
  const isEarly = useRef(false);
  const cameAt = useRef(-Infinity);
  const endWait = useRef<() => void>(undefined);
  useLayoutEffect(() => {
    if (screen === undefined) return;
    cameAt.current = clock.now();
  }, [clock, screen]);
  useEffect(() => () => endWait.current?.(), []);

  function pressOnceHeld(button: Element, { nativeEvent }: PointerEvent) {
    const since = clock.now();
    const letGo = new AbortController();
    const { signal } = letGo;
    const endFrames = eachFrame(clock, () => {
      const held = clock.now() - since;
      if (held < longestTap) return;
      end();
      if (button.isConnected) pressHeld(button, nativeEvent, held);
    });
    function end() {
      letGo.abort();
      endFrames();
    }
    endWait.current = end;
    const endOfFinger = ({ pointerId }: globalThis.PointerEvent) => {
      if (pointerId === nativeEvent.pointerId) end();
    };
    window.addEventListener("pointerup", endOfFinger, { signal, capture: true });
    window.addEventListener("pointercancel", endOfFinger, { signal, capture: true });
    for (const type of ["blur", "pagehide", "visibilitychange"]) {
      window.addEventListener(type, end, { signal });
    }
  }

  return {
    onPointerDownCapture(event) {
      const { target, isPrimary } = event;
      if (isPrimary) endWait.current?.();
      const button = target instanceof Element ? target.closest("button") : null;
      pressed.current = button;
      isEarly.current = !isOnBar(target) && clock.now() - cameAt.current < timeToSee;
      if (!isEarly.current || button?.dataset["slot"] !== "hold-to-say") return;
      event.stopPropagation();
      if (isPrimary) pressOnceHeld(button, event);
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

/** In ms. A finger that stays longer holds the button. */
const longestTap = timeToSee;
