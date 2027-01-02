import { useEffect, useRef } from "react";

/** Tells the open place that its own tab was tapped. What follows happens inside the tap, so a field may take the focus. */
export function tellAgain(): void {
  window.dispatchEvent(new Event(again));
}

/** Calls `onAgain` when the tab of the open place is tapped once more. */
export function useTappedAgain(onAgain: () => void): void {
  const latest = useRef(onAgain);
  useEffect(() => {
    latest.current = onAgain;
  });
  useEffect(() => {
    const hear = () => latest.current();
    window.addEventListener(again, hear);
    return () => window.removeEventListener(again, hear);
  }, []);
}

const again = "place-tapped-again";
