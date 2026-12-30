export const vehicleSize = 4.2;
export const vehicleLength = 170;
export const wheelBase = 90;
export const roofHeight = 133;

export const vehicleBox = { x: -40, y: -140, width: 170, height: 146 } as const;

export const backBumper = 38;
export const frontBumper = 114;

export interface Seat {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  readonly size: number;
  readonly rolled: number;
}

type Ground = (x: number) => number;

export function seatOnGround(groundAt: Ground, x: number): Seat {
  const turns = [-90, -60, -30, 0, 30, 60, 90].map((aside) => tiltAt(groundAt, x + aside));
  return {
    x,
    y: groundAt(x),
    turn: turns.reduce((sum, turn) => sum + turn, 0) / turns.length,
    size: vehicleSize,
    rolled: x / vehicleSize,
  };
}

export function roofOf({ y, turn, size }: Seat): number {
  const angle = (turn * Math.PI) / 180;
  const corners = [roofFrom, roofTo].map((along) => along * Math.sin(angle));
  return y + size * (Math.min(...corners) - roofHeight * Math.cos(angle));
}

const roofFrom = -28;
const roofTo = 104;

function tiltAt(groundAt: Ground, x: number): number {
  const length = wheelBase * vehicleSize;
  const from = groundAt(x);
  const tiltTo = (ahead: number) => Math.atan2(groundAt(x + ahead) - from, ahead);
  const flat = tiltTo(length);
  const nearer = tiltTo(length * Math.cos(flat));
  const angle = tiltTo(length * Math.cos((flat + nearer) / 2));
  return ((angle + nearer) * 90) / Math.PI;
}
