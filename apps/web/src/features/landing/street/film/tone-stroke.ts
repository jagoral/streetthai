import type { Tone } from "@streetthai/ui";
import { toneStrokeCurve, toneStrokePoint, type ToneStrokePoint } from "@streetthai/ui";
import { clamp } from "./numbers.ts";

export interface StrokePlace {
  readonly x: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface DrawnStroke {
  readonly tone: Tone;
  readonly start: number;
  readonly width: number;
  readonly path: string;
  pointAt(share: number): ToneStrokePoint;
}

export function drawStroke(tone: Tone, { x, top, width, height }: StrokePlace): DrawnStroke {
  const placed = (point: ToneStrokePoint) => ({
    x: x + point.x * width,
    y: top + point.y * height,
  });
  const [from, bend, to] = toneStrokeCurve(tone).map((point) => written(placed(point)));
  return {
    tone,
    start: x,
    width,
    path: `M${from}Q${bend} ${to}`,
    pointAt: (share) => placed(toneStrokePoint(tone, share)),
  };
}

export function strokesMarkup(strokes: readonly DrawnStroke[], width: number): string {
  return strokes
    .map(({ path, tone }) => {
      const look = `d="${path}" stroke="var(--tone-${tone})" stroke-width="${width}"`;
      return `<path class="stroke-base" ${look}/><path class="stroke-fill" ${look} pathLength="1" stroke-dasharray="0 2"/>`;
    })
    .join("");
}

export const farToneHeight = 0.52;

export interface Said {
  readonly at: number;
  readonly share: number;
}

export function saidAt(now: number, { starts, ends }: VoiceTimes): Said {
  const at = Math.max(
    0,
    starts.findLastIndex((start) => now >= start),
  );
  const start = starts[at] ?? 0;
  const end = ends[at] ?? start + 1;
  return { at, share: clamp((now - start) / (end - start)) };
}

export interface VoiceTimes {
  readonly starts: readonly number[];
  readonly ends: readonly number[];
  readonly length: number;
}

function written({ x, y }: ToneStrokePoint): string {
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}
