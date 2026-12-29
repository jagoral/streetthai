export const nudge = 40;

export interface Let {
  readonly from: number;
  readonly places: readonly number[];
  readonly way: number;
  readonly pushed: number;
}

export function restingPlace({ from, places, way, pushed }: Let): number | undefined {
  const last = places.at(-1);
  if (last === undefined || from >= last - near || places.some((place) => isNear(place, from)))
    return undefined;
  const nearest = places.reduce((best, place) =>
    Math.abs(place - from) < Math.abs(best - from) ? place : best,
  );
  if (Math.abs(nearest - from) <= nudge && Math.abs(pushed) <= nudge) return nearest;
  return nextPlace({ from, places, way }) ?? nearest;
}

export function nextPlace({ from, places, way }: Omit<Let, "pushed">): number | undefined {
  if (way > 0) return places.find((place) => place > from);
  if (way < 0) return places.findLast((place) => place < from);
  return undefined;
}

export function isNear(place: number, other: number): boolean {
  return Math.abs(place - other) <= near;
}

const near = 1.5;
