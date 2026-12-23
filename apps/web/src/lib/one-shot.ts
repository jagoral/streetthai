import { useEffect, type RefObject } from "react";

/**
 * Calls `onEnd` once the last CSS keyframe animation inside an element has ended or was cut short
 * by hiding it, so a one-shot can be cleared and never replays when the element shows again.
 * `onEnd` must be stable between renders.
 */
export function useOneShotEnd(ref: RefObject<HTMLElement | null>, onEnd: () => void): void {
  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const settle = () => {
      if (!hasRunningOneShot(element)) onEnd();
    };
    element.addEventListener("animationend", settle);
    element.addEventListener("animationcancel", settle);
    return () => {
      element.removeEventListener("animationend", settle);
      element.removeEventListener("animationcancel", settle);
    };
  }, [onEnd, ref]);
}

function hasRunningOneShot(element: Element): boolean {
  return element
    .getAnimations({ subtree: true })
    .some((animation) => animation instanceof CSSAnimation && animation.playState !== "finished");
}
