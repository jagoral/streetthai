/**
 * How far each phone list was scrolled when the Learner left it, for the arrow that leads back to it. Any
 * other way to a list starts a new visit. In memory only.
 */
export interface ListScroll {
  /** Call it when a Back arrow leads to the list called `name`, so that the list opens at its old place. */
  returnTo(name: string): void;
  /** Lets the next return to `name` start at the top. */
  forget(name: string): void;
  /** Call it when the list mounts. It follows the scroll of the page until the returned function is called. */
  follow(name: string): () => void;
}

/** The name under which Learn keeps its place, for the way back from an exercise. */
export const learnPlace = "learn";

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
      else places.delete(name);
      returning = undefined;
      const remember = () => places.set(name, window.scrollY);
      window.addEventListener("scroll", remember, { passive: true });
      return () => window.removeEventListener("scroll", remember);
    },
  };
}
