/**
 * Whether the page with this path is here because the browser loaded it once more. Nobody has opened a phrase then:
 * a tab that was left open on one also loads anew after somebody else has signed in, and it is not their phrase.
 */
export function isReloadOf(
  path: string,
  { getEntriesByType }: Pick<Performance, "getEntriesByType"> = {
    getEntriesByType: (type) => performance.getEntriesByType(type),
  },
): boolean {
  return getEntriesByType("navigation").some(
    (load) =>
      "type" in load &&
      load.type === "reload" &&
      new URL(load.name, "http://here").pathname === path,
  );
}
