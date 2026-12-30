export interface Pushes {
  readonly isWheelTurning: boolean;
  read(delta: number, time: number): Way | undefined;
}

export type Way = 1 | -1;

export function createPushes(): Pushes {
  let way: Way = 1;
  let before = Number.NEGATIVE_INFINITY;
  let sum = 0;
  let countedAt: number | undefined;
  let last: readonly Turn[] = [];
  let [fastest, slowest] = [0, 0];

  function begin(): void {
    sum = 0;
    countedAt = undefined;
    last = [];
    [fastest, slowest] = [0, 0];
  }

  function isAnother(time: number): boolean {
    if (countedAt === undefined) return sum >= leastPush;
    const since = time - countedAt;
    const hasSlowedDown = slowest < 0.6 * fastest;
    if (since > afterFirstSwing && hasSlowedDown && speedOf(last.slice(-2)) > 1.6 * slowest + 6)
      return true;
    const speed = speedOf(last);
    slowest = speed > fastest ? speed : Math.min(slowest, speed);
    fastest = Math.max(fastest, speed);
    return since > whenWheelTurnsOn && isWheelWithNotches(last);
  }

  return {
    get isWheelTurning() {
      return isWheelWithNotches(last);
    },
    read(delta, time) {
      if (delta === 0) return undefined;
      const next = delta > 0 ? 1 : -1;
      const isSteadyWheel =
        next === way &&
        Math.abs(delta) >= leastNotch &&
        countedAt !== undefined &&
        time - countedAt < betweenNotches;
      if ((time - before > quiet && !isSteadyWheel) || next !== way) begin();
      const took = last.length === 0 ? oneFrame : Math.max(oneFrame / 2, time - before);
      way = next;
      before = time;
      sum += Math.abs(delta);
      last = [...last.slice(-3), { size: Math.abs(delta), took }];
      if (!isAnother(time)) return undefined;
      begin();
      countedAt = time;
      return way;
    },
  };
}

interface Turn {
  readonly size: number;
  readonly took: number;
}

const oneFrame = 16;
const quiet = 140;
const leastPush = 4;
const leastNotch = 40;
const betweenNotches = 400;
const afterFirstSwing = 320;
const whenWheelTurnsOn = 900;

function speedOf(turns: readonly Turn[]): number {
  const total = (of: keyof Turn) => turns.reduce((sum, turn) => sum + turn[of], 0);
  return (oneFrame * total("size")) / total("took");
}

function isWheelWithNotches(turns: readonly Turn[]): boolean {
  const first = turns[0]?.size ?? 0;
  return turns.length === 4 && first >= leastNotch && turns.every(({ size }) => size === first);
}
