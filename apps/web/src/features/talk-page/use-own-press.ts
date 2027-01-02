import { useRef, type MouseEvent, type PointerEvent } from "react";

/** The handlers of an element around buttons. */
export interface OwnPress {
  readonly onPointerDownCapture: (event: PointerEvent) => void;
  /** Whether the click belongs to a press that began on a button which is gone by now. Then it reaches nobody. */
  readonly isStray: (event: MouseEvent) => boolean;
}

/**
 * The tap that ends a turn can take its button away. The finger is still there, and its click then goes to the button
 * that came in its place. Such a click counts for nobody. Keys and screen readers press without a finger, and always
 * count.
 */
export function useOwnPress(): OwnPress {
  const pressed = useRef<Element | null>(null);
  return {
    onPointerDownCapture({ target }) {
      pressed.current = buttonOf(target);
    },
    isStray(event) {
      const began = pressed.current;
      pressed.current = null;
      const isGone = began !== null && !began.isConnected;
      if (event.detail === 0 || !isGone) return false;
      event.preventDefault();
      event.stopPropagation();
      return true;
    },
  };
}

function buttonOf(target: EventTarget): Element | null {
  return target instanceof Element ? target.closest("button") : null;
}
