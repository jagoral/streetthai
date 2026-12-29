export type Span = readonly [start: number, end: number];

export function clamp(value: number, least = 0, most = 1): number {
  return Math.min(most, Math.max(least, value));
}

export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

export function passed(value: number, start: number, end: number): number {
  return clamp((value - start) / (end - start));
}

export function soft(share: number): number {
  return share * share * (3 - 2 * share);
}

export function landing(share: number): number {
  return 1 - (1 - share) ** 3;
}

export function travelled(share: number): number {
  return 0.22 * share + 0.78 * soft(share);
}

export function middleOf(start: number, end: number): number {
  return (start + end) / 2;
}
