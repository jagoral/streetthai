import { useEffect, useEffectEvent, useRef, type RefObject } from "react";

/**
 * Whether the button was the last one that was tapped before the app ran, when it could not work yet. The
 * script of `watch-loading.ts` keeps that button. It tells it once.
 */
export function takeEarlyTap(button: HTMLButtonElement | null): boolean {
  if (button === null || Reflect.get(document, "tapped") !== button) return false;
  Reflect.deleteProperty(document, "tapped");
  return true;
}

/**
 * Lets a tap count that came before the app ran. Give the ref to the button that the server sends. A button with a voice
 * needs `EarlyTaps` instead, because a phone lets a voice start only from a tap.
 */
export function useTapBeforeApp(onTap: () => void): RefObject<HTMLButtonElement | null> {
  const button = useRef<HTMLButtonElement>(null);
  const tell = useEffectEvent(onTap);
  useEffect(() => {
    if (takeEarlyTap(button.current)) tell();
  }, []);
  return button;
}
