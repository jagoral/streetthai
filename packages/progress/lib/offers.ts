import { isAcceptedDay, type Day } from "./met-lines.ts";

/** The old phrases that came back on one day, as one area of a browser chose them. */
export interface DayOffer {
  readonly day: Day;
  /** The random name of the area that chose, with how often the end had moved by then: see `areaWithMoves`. */
  readonly area: string;
  readonly lines: readonly string[];
  /** The last phrase of the Scene that the day began with. */
  readonly until: string | null;
  /** The phrases that the Learner has left behind on this day, in this offer or in another one. */
  readonly passed: readonly string[];
}

/**
 * The offer for the newer day. When two areas chose for the same day, `lines` and `until` come from one of them,
 * the same one on every device, and what was left behind on either counts. One with old phrases goes before one
 * without, and then the one whose end has moved more often, so that no older copy takes a move back. Two tabs of one
 * area may have chosen at once, so the area alone does not decide.
 */
export function joinOffers(one: DayOffer, other: DayOffer): DayOffer {
  if (one.day !== other.day) return one.day > other.day ? one : other;
  const isOneEmpty = one.lines.length === 0;
  const isOneFirst =
    isOneEmpty === (other.lines.length === 0) ? nameOf(one) <= nameOf(other) : !isOneEmpty;
  const chosen = isOneFirst ? one : other;
  return { ...chosen, passed: [...new Set([...one.passed, ...other.passed])].toSorted() };
}

/** The offer, or `undefined` when its day comes from a wrong clock. It would win over every real one. */
export function acceptedOffer(offer: DayOffer, today: Day): DayOffer | undefined {
  return isAcceptedDay(offer.day, today) ? offer : undefined;
}

const mostMoves = 99;
const movesPattern = /^!(\d\d):/;

/**
 * The name of an area that has moved the end of its day. The more moves, the further in front it stands, before
 * every random name, so that also a version that knows nothing of moves joins two offers alike.
 */
export function areaWithMoves(area: string, moves: number): string {
  if (moves === 0) return area;
  return `!${String(mostMoves - Math.min(moves, mostMoves)).padStart(2, "0")}:${area}`;
}

/** How often the end of a day had moved when `area` chose it. */
export function movesIn(area: string): number {
  const rest = movesPattern.exec(area)?.[1];
  return rest === undefined ? 0 : mostMoves - Number(rest);
}

function nameOf({ area, lines, until }: DayOffer): string {
  return JSON.stringify([area, lines, until]);
}
