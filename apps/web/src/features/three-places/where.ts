/**
 * Where the pages of the three places live. Nothing else knows it, apart from the names of the route files, so that
 * they can take the addresses of the tabs by a change here.
 */
export const where = {
  today: "/new",
  days: "/new/days",
  phrases: "/new/phrases",
  place: "/new/phrases/places/$id",
  practise: "/new/phrases/practise",
  lines: "/new/phrases/lines",
} as const;

/** Whether a path is a page of the three places, and not one of the tabs or a page that opens from them. */
export function isInPlaces(path: string): boolean {
  return /^\/new(\/|$)/.test(path);
}
