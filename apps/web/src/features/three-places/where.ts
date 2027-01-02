/** Where the pages of the three places live. */
export const where = {
  today: "/",
  days: "/days",
  /** One day. Which one stands behind the `#`, as `addressOfDay` makes it, so that no server hears of it. */
  day: "/days/told",
  /** A month of them, hands free: `#2026-12`. */
  month: "/days/hear",
  /** A whole talk, as `addressOfTalk` names it, and the newest one without an address. */
  held: "/days/held",
  people: "/days/people",
  /** Today's talk, over the whole screen and outside the frame with the three places. */
  talk: "/talk",
  /** The first visit of somebody who has held no talk yet. */
  start: "/start",
  phrases: "/phrases",
  place: "/phrases/places/$id",
  practise: "/phrases/practise",
  lines: "/phrases/lines",
  phrase: "/phrases/$id",
  /** The page of a phrase with its first reply large. */
  replies: "/phrases/$id/replies",
  dishes: "/food",
  dish: "/food/$slug",
  topic: "/topics/$id",
} as const;

/** Whether a path is a page of the three places, which their frame holds, and not one that only opens from them. */
export function isInPlaces(path: string): boolean {
  if (/^\/phrases\/(words|build|app-shell)(\/|$)/.test(path)) return false;
  return path === where.today || /^\/(days|phrases|food|topics)(\/|$)/.test(path);
}

/** Whether a page is one phrase, dish or Topic. Its own keys stand on a phone where the bar stands elsewhere. */
export function hasOwnKeys(path: string): boolean {
  return (
    isInPlaces(path) &&
    /^\/(food|topics|phrases(?!\/(lines|places|practise)(\/|$)))\/[^/]+(\/replies)?\/?$/.test(path)
  );
}

/** The place in the bar and the rail that a page belongs to, or -1. Nearly everything that only opens from the three places belongs to Phrases. */
export function placeOf(path: string): number {
  if (path === where.today) return 0;
  if (/^\/days(\/|$)/.test(path)) return 1;
  return /^\/(phrases|food|topics|prices|answers|sounds|stall|plans)(\/|$)/.test(path) ? 2 : -1;
}

/** Whether the bar stands under a page of the three places. What takes the whole phone has its own way back, and a phrase, a dish and a Topic have their own keys. */
export function hasBar(path: string): boolean {
  return !hasOwnKeys(path) && !wholePhone.some((page) => page === path.replace(/\/$/, ""));
}

/** How deep a page of the three places lies, for the way in which the screen changes. What opens from them lies over all of them. */
export function depthInPlaces(path: string): number {
  if (path === where.today || path === where.days || path === where.phrases) return -1;
  if (path === where.dishes || path.startsWith("/topics/")) return -0.4;
  return hasOwnKeys(path) ? -0.2 : -0.5;
}

const wholePhone: readonly string[] = [where.day, where.month, where.held];
