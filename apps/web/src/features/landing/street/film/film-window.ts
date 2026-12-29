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

export function filmWindow(width: number, height: number): FilmWindow {
  const isPhone = width <= 760 || width / height < 0.9;
  const unit = isPhone
    ? clamp(Math.min(width / 390, height / 720), 0.7, 1.9)
    : clamp(Math.min(width / 1440, height / 900), 0.38, 2);
  const isLow = isPhone && height / unit < 815;
  const seaTop = seaOf({ height, unit, isPhone, isLow });
  const glassZoom = isPhone ? width / 98.5 : Math.max(width / 95.5, seaTop / 62);
  const barHeight = Math.max(height < 540 ? 45 : 60, 76 * unit);
  return { width, height, isPhone, isLow, unit, seaTop, glassZoom, barHeight };
}

function seaOf({
  height,
  unit,
  isPhone,
  isLow,
}: Pick<FilmWindow, "height" | "unit" | "isPhone" | "isLow">): number {
  if (isLow) return height * 0.85;
  return isPhone ? height * 0.79 + 14 * unit : height * 0.75 + 44 * unit;
}
