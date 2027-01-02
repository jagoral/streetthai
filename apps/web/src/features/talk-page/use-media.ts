import { useSyncExternalStore } from "react";

/** Whether somebody asked their device for more contrast. A page then never goes dark by itself. */
export const useMoreContrast = follow("(prefers-contrast: more)");

/** Whether the phone is low, as `compact` of `styles.css` has it. A page then tells the story in fewer words. */
export const useLowPhone = follow("(height < 43.75rem) and (width < 1024px)");

/** Whether the page has its layout for a laptop. */
export const useLaptop = follow("(width >= 1024px)");

function follow(query: string): () => boolean {
  const isSo = () => matchMedia(query).matches;
  const subscribe = (listener: () => void) => {
    const asked = matchMedia(query);
    asked.addEventListener("change", listener);
    return () => asked.removeEventListener("change", listener);
  };
  return () => useSyncExternalStore(subscribe, isSo, () => false);
}
