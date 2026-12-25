import { useEffect } from "react";

/**
 * Gives the focus to the title of the next screen when nothing else there took it, as after a page that was
 * opened by its address. The title needs `tabIndex={-1}`.
 */
export function useTitleFocusAfter(): void {
  useEffect(
    () => () => {
      if (document.activeElement !== document.body) return;
      document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
    },
    [],
  );
}
