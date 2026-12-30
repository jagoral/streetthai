import { clamp } from "./numbers.ts";

export interface FilmWindow {
  readonly width: number;
  readonly height: number;
  readonly isPhone: boolean;
  readonly isLow: boolean;
  readonly unit: number;
  readonly seaTop: number;
  readonly glassZoom: number;
  readonly barHeight: number;
}

export interface WindowSeen {
  readonly width: number;
  readonly height: number;
  readonly tallest: number;
}

export function windowSeen(
  now: WindowSeen,
  before: WindowSeen | undefined,
  hasMovingBars: boolean,
): WindowSeen {
  if (!hasMovingBars) return now;
  const known = before?.width === now.width ? before : now;
  const height = Math.min(known.height, now.height);
  const tallest = Math.max(known.tallest, now.tallest, Math.round(height * withoutBars));
  const isKnown = height === known.height && tallest === known.tallest;
  return isKnown ? known : { width: now.width, height, tallest };
}

export function filmWindow(width: number, height: number): FilmWindow {
  const isPhone = width / height < (width <= 760 ? 1.2 : 0.9);
  const unit = isPhone
    ? clamp(Math.min(width / 390, height / 720), 0.7, 1.9)
    : clamp(Math.min(width / 1440, height / 900), 0.38, 2);
  const isLow = isPhone && height / unit < 815;
  const seaTop = seaOf({ height, unit, isPhone, isLow });
  const glassZoom = isPhone ? width / 98.5 : Math.max(width / 95.5, seaTop / 62);
  const barHeight = Math.max(height < 540 ? 45 : 60, 76 * unit);
  return { width, height, isPhone, isLow, unit, seaTop, glassZoom, barHeight };
}

const withoutBars = 1.2;

function seaOf({
  height,
  unit,
  isPhone,
  isLow,
}: Pick<FilmWindow, "height" | "unit" | "isPhone" | "isLow">): number {
  if (isLow) return height * 0.7;
  if (isPhone) return height * 0.64 + 14 * unit;
  return height * 0.75 + 44 * unit + (height < 540 ? 20 : 0);
}
