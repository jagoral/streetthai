/** A value that swings to its target. */
export interface Swing {
  value: number;
  target: number;
  speed: number;
  stiffness: number;
  damping: number;
}

export function swing(value: number, stiffness: number, damping: number): Swing {
  return { value, target: value, speed: 0, stiffness, damping };
}

export function advance(item: Swing, seconds: number): void {
  item.speed += ((item.target - item.value) * item.stiffness - item.speed * item.damping) * seconds;
  item.value += item.speed * seconds;
}

export function clamp(value: number, low = 0, high = 1): number {
  return Math.min(high, Math.max(low, value));
}

export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

/** 0 to 1 with a soft start and a soft end. */
export function ease(share: number): number {
  const held = clamp(share);
  return held * held * (3 - 2 * held);
}

/** How much of the way to its target a value goes in some time, the same at every frame rate. */
export function follow(rate: number, seconds: number): number {
  return 1 - Math.exp(-rate * seconds);
}
