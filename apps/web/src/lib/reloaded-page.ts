let hasLeft = false;

/** Call it when somebody leaves the page that the browser has loaded. Whoever comes back to it then opens it. */
export function leaveLoadedPage(): void {
  hasLeft = true;
}

/**
 * Whether the page with this path is here because the browser loaded it once more, also with Back or after a restart. Nobody has opened a phrase then:
 * a tab that was left open on one also loads anew after somebody else has signed in, and it is not their phrase.
 */
export function isReloadOf(
  path: string,
  { getEntriesByType }: Pick<Performance, "getEntriesByType"> = {
    getEntriesByType: (type) => performance.getEntriesByType(type),
  },
): boolean {
  if (hasLeft) return false;
  return getEntriesByType("navigation").some(
    (load) =>
      "type" in load &&
      (load.type === "reload" || load.type === "back_forward") &&
      new URL(load.name, "http://here").pathname === path,
  );
}
