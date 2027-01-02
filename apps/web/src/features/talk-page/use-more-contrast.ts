import { useSyncExternalStore } from "react";

/** Whether somebody asked their device for more contrast. A page then never goes dark by itself. */
export function useMoreContrast(): boolean {
  return useSyncExternalStore(subscribe, isSet, () => false);
}

function subscribe(listener: () => void): () => void {
  const asked = matchMedia(query);
  asked.addEventListener("change", listener);
  return () => asked.removeEventListener("change", listener);
}

function isSet(): boolean {
  return matchMedia(query).matches;
}

const query = "(prefers-contrast: more)";
