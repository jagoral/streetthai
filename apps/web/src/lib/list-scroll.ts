/** How far each phone list was scrolled, for the arrow that leads back to it. In memory only. */
export interface ListScroll {
  /** Call it when a Back arrow leads to the list called `name`, so that the list opens at its old place. */
  returnTo(name: string): void;
  /** Lets the next return to `name` start at the top. */
  forget(name: string): void;
  /** Call it when the list mounts. It follows the scroll of the page until the returned function is called. */
  follow(name: string): () => void;
}

export function createListScroll(): ListScroll {
  const places = new Map<string, number>();
  let returning: string | undefined;
  return {
    returnTo(name) {
      returning = name;
    },
    forget(name) {
      places.delete(name);
    },
    follow(name) {
      if (returning === name) window.scrollTo({ top: places.get(name) ?? 0, behavior: "instant" });
      returning = undefined;
      const remember = () => places.set(name, window.scrollY);
      window.addEventListener("scroll", remember, { passive: true });
      return () => window.removeEventListener("scroll", remember);
    },
  };
}
