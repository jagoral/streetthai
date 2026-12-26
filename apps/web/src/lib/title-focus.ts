import type { AnyRouter } from "@tanstack/react-router";

/**
 * Gives the focus to the title of each new page, so that a screen reader says where the Learner is. It leaves
 * the focus alone when anything else has it, such as the row that the way back leads to, the main button of
 * the first conversation or a tab, and when a live line of the page says the new page itself, as after Next.
 * Before the first tap or key nobody has moved: a page may lead on to another by itself. A change of the
 * search or the hash is not a new page. The title needs `tabIndex={-1}` and shows no ring.
 */
export function focusNewTitles(
  router: AnyRouter,
  hasActed = () => navigator.userActivation.hasBeenActive,
): void {
  router.subscribe("onRendered", ({ fromLocation, pathChanged }) => {
    if (fromLocation === undefined || !pathChanged || !hasActed()) return;
    requestAnimationFrame(focusTitle);
  });
}

function focusTitle(): void {
  if (document.activeElement !== document.body) return;
  if (document.querySelector('main [aria-live="polite"]:not(:empty)') !== null) return;
  const titles = [...document.querySelectorAll<HTMLElement>("main h1")];
  titles.find((title) => title.closest("[inert]") === null)?.focus({ preventScroll: true });
}
