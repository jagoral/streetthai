import { findAll } from "./film-error.ts";

let followed: string | null = null;

/** Keeps the way into a Topic that somebody took, so that the focus is there again after Back. */
export function rememberFollowedLink(page: HTMLElement, signal: AbortSignal): void {
  page.addEventListener(
    "click",
    ({ target }) => {
      const link = target instanceof Element ? target.closest('a[href^="/"]') : null;
      if (link !== null) followed = link.getAttribute("href");
    },
    { signal },
  );
}

export function focusFollowedLink(page: HTMLElement): void {
  const way = followed;
  followed = null;
  if (way === null || document.activeElement !== document.body) return;
  const link = findAll<HTMLElement>(page, "a").find((one) => {
    const { top, bottom } = one.getBoundingClientRect();
    return one.getAttribute("href") === way && top >= 0 && bottom <= window.innerHeight;
  });
  link?.focus({ preventScroll: true });
}
