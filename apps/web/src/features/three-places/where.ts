/**
 * Where the pages of the three places live. They take the addresses of the tabs by a change in this file and of the
 * names of the route files.
 */
export const where = {
  today: "/new",
  days: "/new/days",
  /** One day. Which one stands behind the `#`, as `addressOfDay` makes it, so that no server hears of it. */
  day: "/new/days/told",
  /** A month of them, hands free: `#2026-12`. */
  month: "/new/days/hear",
  /** A whole talk, as `addressOfTalk` names it, and the newest one without an address. */
  held: "/new/days/held",
  people: "/new/days/people",
  /** Today's talk, over the whole screen and outside the frame with the three places. */
  talk: "/new/talk",
  /** The first visit of somebody who has held no talk yet. */
  start: "/new/start",
  phrases: "/new/phrases",
  place: "/new/phrases/places/$id",
  practise: "/new/phrases/practise",
  lines: "/new/phrases/lines",
  phrase: "/new/phrases/$id",
  /** The page of a phrase with its first reply large. */
  replies: "/new/phrases/$id/replies",
  dishes: "/new/food",
  dish: "/new/food/$slug",
  topic: "/new/topics/$id",
} as const;

/** Whether a path is a page of the three places, and not one of the tabs or a page that opens from them. */
export function isInPlaces(path: string): boolean {
  return /^\/new(\/|$)/.test(path);
}

/** Whether a page is one phrase, dish or Topic. Its own keys stand on a phone where the bar stands elsewhere. */
export function hasOwnKeys(path: string): boolean {
  return /^\/new\/(food|topics|phrases(?!\/(lines|places|practise)(\/|$)))\/[^/]+(\/replies)?\/?$/.test(
    path,
  );
}

/** The place in the bar and the rail that a page belongs to. What opens from the three places and has no place of its own belongs to Phrases. */
export function placeOf(path: string): number {
  const at = tops.findLastIndex((top) => path === top || path.startsWith(`${top}/`));
  if (isBehindPhrases(path) || (!isInPlaces(path) && path !== "/")) return tops.length - 1;
  return Math.max(at, 0);
}

/** Whether a page opens from Phrases, although its address does not begin with that one. */
export function isBehindPhrases(path: string): boolean {
  return /^\/new\/(food|topics)(\/|$)/.test(path);
}

/** Whether the bar stands under a page of the three places. What takes the whole phone has its own way back, and a phrase, a dish and a Topic have their own keys. */
export function hasBar(path: string): boolean {
  return !hasOwnKeys(path) && !wholePhone.some((page) => page === path.replace(/\/$/, ""));
}

/** How deep a page of the three places lies, for the way in which the screen changes. Today's tabs, at 0, lie over all of them. */
export function depthInPlaces(path: string): number {
  if (path === where.today || path === where.days || path === where.phrases) return -1;
  if (path === where.dishes || path.startsWith("/new/topics/")) return -0.4;
  return hasOwnKeys(path) ? -0.2 : -0.5;
}

/** In the order of the bar and the rail. */
const tops: readonly string[] = [where.today, where.days, where.phrases];

const wholePhone: readonly string[] = [where.day, where.month, where.held];
