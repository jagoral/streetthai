/** How far something still is from its place, and how fast that changes per ms. */
export interface Distance {
  readonly left: number;
  readonly speed: number;
}

export interface SpringMoment {
  readonly ms: number;
  readonly delay: number;
  readonly duration: number;
}

/**
 * The distance that is left after `ms` on a spring with a response of 0.36 s and no bounce, which starts
 * after `delay`. It reaches 0 exactly at `duration`, so nothing jumps when the glide ends.
 */
export function distanceLeft(start: Distance, { ms, delay, duration }: SpringMoment): number {
  if (ms >= duration) return 0;
  const rest = settle(start, duration - delay);
  const run = Math.max(0, ms - delay);
  return settle(start, run) - (rest * run) / (duration - delay);
}

function settle({ left, speed }: Distance, ms: number): number {
  return (left + (speed + pull * left) * ms) * Math.exp(-pull * ms);
}

const response = 360;
const pull = (2 * Math.PI) / response;
