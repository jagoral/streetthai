import { findAll } from "./film-error.ts";

let followed: string | null = null;

/** Keeps the way into a Topic that somebody took by key, so that the focus is there again after Back. */
export function rememberFollowedLink(page: HTMLElement, signal: AbortSignal): void {
  page.addEventListener(
    "click",
    ({ target, detail }) => {
      const link = target instanceof Element ? target.closest('a[href^="/"]') : null;
      if (link !== null) followed = detail === 0 ? link.getAttribute("href") : null;
    },
    { signal },
  );
}

/** The page may find its old place only after the film began, so this looks again until the visitor does something. */
export function focusFollowedLink(page: HTMLElement, signal: AbortSignal): void {
  let way = followed;
  followed = null;
  const look = () => {
    if (way === null || document.activeElement !== document.body) return;
    const link = findAll<HTMLElement>(page, "a").find((one) => {
      const { top, bottom } = one.getBoundingClientRect();
      return one.getAttribute("href") === way && top >= 0 && bottom <= window.innerHeight;
    });
    if (link === undefined) return;
    way = null;
    link.focus({ preventScroll: true });
  };
  look();
  if (way === null) return;
  window.addEventListener("scroll", look, { passive: true, signal });
  for (const own of ["pointerdown", "touchstart", "wheel", "keydown"])
    window.addEventListener(own, () => (way = null), { capture: true, passive: true, signal });
}
