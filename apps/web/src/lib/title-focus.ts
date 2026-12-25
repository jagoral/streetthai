import type { AnyRouter } from "@tanstack/react-router";

/**
 * Gives the focus to the title of each new page, so that a screen reader says where the Learner is. It leaves
 * the focus alone when anything else has it, such as the row that the way back leads to, the main button of
 * the first conversation or a tab. A change of the search or the hash is not a new page. The title needs
 * `tabIndex={-1}` and shows no ring.
 */
export function focusNewTitles(router: AnyRouter): void {
  router.subscribe("onRendered", ({ fromLocation, pathChanged }) => {
    if (fromLocation === undefined || !pathChanged) return;
    requestAnimationFrame(focusTitle);
  });
}

function focusTitle(): void {
  if (document.activeElement !== document.body) return;
  document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
}
