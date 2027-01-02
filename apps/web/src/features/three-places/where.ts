/**
 * Where the pages of the three places live. They take the addresses of the tabs by a change in this file and of the
 * names of the route files.
 */
export const where = {
  today: "/new",
  /** Over the whole screen, outside the frame with the three places. */
  talk: "/new/talk",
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

/** How deep a page of the three places lies, for the way in which the screen changes. Today's tabs, at 0, lie over all of them. */
export function depthInPlaces(path: string): number {
  return path === where.today || path === where.days || path === where.phrases ? -1 : -0.5;
}
