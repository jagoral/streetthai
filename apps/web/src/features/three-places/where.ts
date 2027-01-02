/**
 * Where the pages of the three places live. They take the addresses of the tabs by a change in this file and of the
 * names of the route files.
 */
export const where = {
  today: "/new",
  /** Over the whole screen, outside the frame with the three places. */
  talk: "/new/talk",
  days: "/new/days",
  /** One day. Which one stands behind the `#`, as `addressOfDay` makes it, so that no server hears of it. */
  day: "/new/days/told",
  /** A month of them, hands free: `#2026-12`. */
  month: "/new/days/hear",
  /** A whole talk, as `addressOfTalk` names it, and the newest one without an address. */
  held: "/new/days/held",
  people: "/new/days/people",
  /** Today's talk, and a whole one again with its name behind the `#`. */
  talk: "/new/talk",
  phrases: "/new/phrases",
  place: "/new/phrases/places/$id",
  practise: "/new/phrases/practise",
  lines: "/new/phrases/lines",
} as const;

/** Whether a path is a page of the three places, and not one of the tabs or a page that opens from them. */
export function isInPlaces(path: string): boolean {
  return /^\/new(\/|$)/.test(path);
}

/** Whether the bar stands under a page of the three places. What takes the whole phone has its own way back. */
export function hasBar(path: string): boolean {
  return !wholePhone.some((page) => page === path.replace(/\/$/, ""));
}

/** How deep a page of the three places lies, for the way in which the screen changes. Today's tabs, at 0, lie over all of them. */
export function depthInPlaces(path: string): number {
  return path === where.today || path === where.days || path === where.phrases ? -1 : -0.5;
}

const wholePhone: readonly string[] = [where.day, where.month, where.held];
