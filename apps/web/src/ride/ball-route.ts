/** A point in px, from the top left corner of the phrase. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The open space around a phrase that the ball flies through. */
export interface Surroundings {
  /** The `x` of the empty margin left of the words. */
  readonly margin: number;
  /** The `y` below the last row. */
  readonly below: number;
}

/**
 * The flight from Play, or from anywhere the ball turned round, to a point on the first row: a bend
 * into the left margin, up beside the words, and in from the side. `undefined` when a word lies
 * between `from` and the margin.
 */
export function routeToPhrase(
  from: Point,
  to: Point,
  { margin, below }: Surroundings,
): readonly Point[] | undefined {
  const enter = { x: margin, y: to.y + entryHeight };
  const approach = curve(
    enter,
    { x: margin, y: to.y + entryHeight / 4 },
    { x: margin + (to.x - margin) * 0.2, y: to.y },
    to,
  );
  if (from.x <= margin + 1) return [from, ...approach];
  if (from.y < below) return undefined;
  const bend = Math.min(bendHeight, from.y - below);
  const join = { x: margin, y: from.y - bend };
  return [...bendBetween(from, join), ...approach];
}

/**
 * The flight home to Play: a soft drop from below the last row or from the last row itself, or back
 * down the margin. `undefined` when a word lies in the way.
 */
export function routeHome(
  from: Point,
  home: Point,
  { margin, below }: Surroundings,
  onLastRow: boolean,
): readonly Point[] | undefined {
  if (from.y >= below || onLastRow) return bendBetween(from, home);
  if (from.x > margin + 1) return undefined;
  const bend = Math.min(bendHeight, Math.max(0, home.y - below));
  return [from, ...bendBetween({ x: margin, y: home.y - bend }, home)];
}

/** The point a `share` of the way along a route, from 0 to 1, at an even speed. */
export function pointAlong(route: readonly Point[], share: number): Point {
  const [start = { x: 0, y: 0 }, ...rest] = route;
  const lengths = rest.map((point, index) => distance(route[index] ?? start, point));
  let left = share * lengths.reduce((total, length) => total + length, 0);
  let previous = start;
  for (const [index, point] of rest.entries()) {
    const length = lengths[index] ?? 0;
    if (left <= length && length > 0) return between(previous, point, left / length);
    left -= length;
    previous = point;
  }
  return previous;
}

export function between(from: Point, to: Point, share: number): Point {
  return { x: mix(from.x, to.x, share), y: mix(from.y, to.y, share) };
}

export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

const entryHeight = 16;
const bendHeight = 112;
const curveSteps = 24;

function bendBetween(from: Point, to: Point): readonly Point[] {
  const height = to.y - from.y;
  return curve(
    from,
    { x: from.x, y: from.y + height * 0.6 },
    { x: to.x, y: to.y - height * 0.5 },
    to,
  );
}

function curve(from: Point, leave: Point, arrive: Point, to: Point): readonly Point[] {
  return Array.from({ length: curveSteps + 1 }, (_, step) => {
    const share = step / curveSteps;
    const first = between(from, leave, share);
    const second = between(leave, arrive, share);
    const third = between(arrive, to, share);
    return between(between(first, second, share), between(second, third, share), share);
  });
}

function distance(from: Point, to: Point): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}
