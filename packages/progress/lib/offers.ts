import { isAcceptedDay, type Day } from "./met-lines.ts";

/** The old phrases that came back on one day, as one area of a browser chose them. */
export interface DayOffer {
  readonly day: Day;
  /** The random name of the area that chose. */
  readonly area: string;
  readonly lines: readonly string[];
  /** The last phrase of the Scene that the day began with. */
  readonly until: string | null;
  /** The phrases that the Learner has left behind on this day, in this offer or in another one. */
  readonly passed: readonly string[];
}

/**
 * The offer for the newer day. When two areas chose for the same day, `lines` and `until` come from one of them,
 * the same one on every device, and what was left behind on either counts. Two tabs of one area may have chosen
 * at once, so the area alone does not decide.
 */
export function joinOffers(one: DayOffer, other: DayOffer): DayOffer {
  if (one.day !== other.day) return one.day > other.day ? one : other;
  const chosen = nameOf(one) <= nameOf(other) ? one : other;
  return { ...chosen, passed: [...new Set([...one.passed, ...other.passed])].toSorted() };
}

/** The offer, or `undefined` when its day comes from a wrong clock. It would win over every real one. */
export function acceptedOffer(offer: DayOffer, today: Day): DayOffer | undefined {
  return isAcceptedDay(offer.day, today) ? offer : undefined;
}

function nameOf({ area, lines, until }: DayOffer): string {
  return JSON.stringify([area, lines, until]);
}
