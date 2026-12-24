/** A point in px, from the top left corner of the phrase. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * The flight home to Play: a soft drop from the last row, or from below it. `undefined` from any other
 * row, because a word lies in the way. `below` is the `y` under the last row.
 */
export function routeHome(
  from: Point,
  home: Point,
  below: number,
  onLastRow: boolean,
): readonly Point[] | undefined {
  return from.y >= below || onLastRow ? bendBetween(from, home) : undefined;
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

/** Eases a `share` of a move: slow at both ends. */
export function slowFastSlow(share: number): number {
  return share * share * (3 - 2 * share);
}

export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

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
