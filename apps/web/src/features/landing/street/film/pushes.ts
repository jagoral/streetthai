export interface Pushes {
  read(delta: number, time: number): Way | undefined;
}

export type Way = 1 | -1;

export function createPushes(): Pushes {
  let way: Way = 1;
  let before = Number.NEGATIVE_INFINITY;
  let sum = 0;
  let countedAt: number | undefined;
  let sizes: number[] = [];
  let lowest = Number.POSITIVE_INFINITY;
  let highest = 0;

  function begin(): void {
    sum = 0;
    countedAt = undefined;
    sizes = [];
    lowest = Number.POSITIVE_INFINITY;
    highest = 0;
  }

  function isAnother(time: number): boolean {
    if (countedAt === undefined) return sum >= leastPush;
    const since = time - countedAt;
    const [now, lately] = [meanOf(sizes.slice(-2)), meanOf(sizes.slice(-4))];
    if (since > afterFirstSwing && now > 1.6 * lowest + 6) return true;
    lowest = Math.min(lowest, lately);
    highest = Math.max(highest, lately);
    return since > whenStillPushing && lately >= 0.7 * highest;
  }

  return {
    read(delta, time) {
      if (delta === 0) return undefined;
      const next = delta > 0 ? 1 : -1;
      if (time - before > quiet || next !== way) begin();
      way = next;
      before = time;
      sum += Math.abs(delta);
      sizes = [...sizes.slice(-3), Math.abs(delta)];
      if (!isAnother(time)) return undefined;
      begin();
      countedAt = time;
      return way;
    },
  };
}

const quiet = 140;
const leastPush = 4;
const afterFirstSwing = 320;
const whenStillPushing = 900;

function meanOf(sizes: readonly number[]): number {
  return sizes.reduce((sum, size) => sum + size, 0) / sizes.length;
}
