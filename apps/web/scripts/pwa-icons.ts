import { designTokens } from "@streetthai/ui";
import { deflateSync } from "node:zlib";

export interface PwaIcon {
  file: string;
  size: number;
  tile: "rounded" | "full-bleed";
}

export type Point = readonly [x: number, y: number];

/**
 * Every PNG icon the PWA ships from `apps/web/public`. The manifest's `any` icons are rounded tiles with
 * transparent corners; the maskable icon and the apple-touch-icon are full-bleed opaque squares that the
 * platform masks itself.
 */
export const pwaIcons = [
  { file: "pwa-192x192.png", size: 192, tile: "rounded" },
  { file: "pwa-512x512.png", size: 512, tile: "rounded" },
  { file: "maskable-512x512.png", size: 512, tile: "full-bleed" },
  { file: "apple-touch-icon.png", size: 180, tile: "full-bleed" },
] as const satisfies readonly PwaIcon[];

/**
 * Renders the loop mark (ADR-0004) as a PNG: the dark `low` tone stroke on a dark `background` tile, its ink
 * box 78% of the canvas wide and centred, which keeps every mark pixel inside the 80% maskable safe circle.
 * Rounded tiles have a 12% corner radius and are RGBA; full-bleed tiles are opaque RGB. Coverage is computed
 * analytically per sub-row with arithmetic and square roots only, so the output is anti-aliased and
 * byte-for-byte deterministic on every platform.
 */
export function renderPwaIcon(icon: PwaIcon): Buffer {
  const { size } = icon;
  const rounded = icon.tile === "rounded";
  const tile = hexToRgb(designTokens.dark.color.background);
  const mark = hexToRgb(designTokens.dark.tone.low);
  const rows = capsuleRows(size);
  const channels = rounded ? 4 : 3;
  const rowLength = 1 + size * channels;
  const raw = Buffer.alloc(rowLength * size);
  for (let row = 0; row < size; row += 1) {
    const tileCoverage = new Float64Array(size);
    const markCoverage = new Float64Array(size);
    const candidates = rows[row] ?? [];
    for (let sub = 0; sub < subRows; sub += 1) {
      const y = row + (sub + 0.5) / subRows;
      for (const [start, end] of rounded ? roundedTileSpans(y, size) : [[0, size] as const]) {
        accumulate(tileCoverage, start, end);
      }
      for (const [start, end] of union(candidates.flatMap((capsule) => capsuleSpan(capsule, y)))) {
        accumulate(markCoverage, start, end);
      }
    }
    for (let column = 0; column < size; column += 1) {
      const coverage = (markCoverage[column] ?? 0) / subRows;
      const pixel = tile.map((channel, at) =>
        Math.round(channel + ((mark[at] ?? 0) - channel) * coverage),
      );
      if (rounded) pixel.push(Math.round(((tileCoverage[column] ?? 0) / subRows) * 255));
      raw.set(pixel, row * rowLength + 1 + column * channels);
    }
  }
  return Buffer.concat([
    pngSignature,
    chunk("IHDR", header(size, rounded ? rgbaColorType : rgbColorType)),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * Maps a point of the loop mark's stroke master (the `viewBox` units of its SVG) to pixel coordinates on a
 * `size` icon canvas.
 */
export function markToPixel(size: number, [x, y]: Point): Point {
  const { scale, left, top } = placement(size);
  return [left + x * scale, top + y * scale];
}

type Span = readonly [start: number, end: number];

interface Capsule {
  from: Point;
  to: Point;
  radius: number;
}

type PixelCapsule = Capsule & {
  directionX: number;
  directionY: number;
  length: number;
  top: number;
  bottom: number;
};

interface Arc {
  center: Point;
  radius: number;
  turn: number;
  rx: number;
  ry: number;
}

const markShare = 0.78;
const tileRadiusShare = 0.12;
const subRows = 16;
const maxSegment = 2;
const rgbColorType = 2;
const rgbaColorType = 6;

const strokeMaster = [
  {
    width: 43,
    paths: [
      "M23.12 17.95 A69.88 69.88 0 0 1 139.75 69.88 L139.75 162.28 A44.72 44.72 0 0 1 95.03 207 L44.72 207 A44.72 44.72 0 0 1 0 162.28",
      "M0 162.28 L0 130.01",
      "M139.75 -66.65 L0 -66.65 A78.26 68.8 0 0 1 139.75 -109.21",
      "M139.75 -66.65 L139.75 -199.95",
      "M234.35 207 L234.35 139.04 C234.35 111.99 254.76 113.04 271.41 91.74 L222.31 69.87 L245.13 33.35 A70.95 70.95 0 0 1 376.25 70.95 L376.25 207 A77.42 77.42 0 0 0 417.22 275.3 C465.46 301.04 519.47 264.2 548.26 233.78 A189.5 189.5 0 0 0 410.65 -86 L258.18 -86",
      "M284.93 293 L17.5 293 A189.5 189.5 0 0 1 -113.55 -33.38",
    ],
  },
  {
    width: 33.54,
    paths: [
      "M-4.73 130.01 L-4.73 103.88",
      "M-4.73 103.88 A29.67 29.67 0 0 1 39.78 78.18 A29.67 29.67 0 0 1 39.77 129.57 A29.67 29.67 0 0 1 -4.73 103.88",
    ],
  },
] as const;

const strokeMasterErrors = {
  UNSUPPORTED_COMMAND:
    "A stroke master path uses a command other than one leading M, then L, C or A",
  ROTATED_ARC: "A stroke master arc has an x-axis rotation, which the flattener does not support",
} as const;

class StrokeMasterError extends Error {
  constructor(reason: keyof typeof strokeMasterErrors) {
    super(strokeMasterErrors[reason]);
    this.name = "StrokeMasterError";
  }
}

const markCapsules = strokeMaster.flatMap(({ width, paths }) =>
  paths.flatMap((path) => {
    const points = flattenPath(path);
    return points.slice(1).map((to, index): Capsule => ({
      from: points[index] ?? to,
      to,
      radius: width / 2,
    }));
  }),
);

const inkBox = markCapsules.reduce(
  (box, { from, to, radius }) => ({
    left: Math.min(box.left, from[0] - radius, to[0] - radius),
    top: Math.min(box.top, from[1] - radius, to[1] - radius),
    right: Math.max(box.right, from[0] + radius, to[0] + radius),
    bottom: Math.max(box.bottom, from[1] + radius, to[1] + radius),
  }),
  {
    left: Number.POSITIVE_INFINITY,
    top: Number.POSITIVE_INFINITY,
    right: Number.NEGATIVE_INFINITY,
    bottom: Number.NEGATIVE_INFINITY,
  },
);

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

interface Placement {
  scale: number;
  left: number;
  top: number;
}

function placement(size: number): Placement {
  const scale = (size * markShare) / (inkBox.right - inkBox.left);
  return {
    scale,
    left: size / 2 - ((inkBox.left + inkBox.right) / 2) * scale,
    top: size / 2 - ((inkBox.top + inkBox.bottom) / 2) * scale,
  };
}

function capsuleRows(size: number): readonly PixelCapsule[][] {
  const { scale } = placement(size);
  const rows = Array.from({ length: size }, (): PixelCapsule[] => []);
  for (const capsule of markCapsules) {
    const from = markToPixel(size, capsule.from);
    const to = markToPixel(size, capsule.to);
    const radius = capsule.radius * scale;
    const length = Math.sqrt(
      (to[0] - from[0]) * (to[0] - from[0]) + (to[1] - from[1]) * (to[1] - from[1]),
    );
    const pixel: PixelCapsule = {
      from,
      to,
      radius,
      directionX: length === 0 ? 0 : (to[0] - from[0]) / length,
      directionY: length === 0 ? 0 : (to[1] - from[1]) / length,
      length,
      top: Math.min(from[1], to[1]) - radius,
      bottom: Math.max(from[1], to[1]) + radius,
    };
    const last = Math.min(size - 1, Math.floor(pixel.bottom));
    for (let row = Math.max(0, Math.floor(pixel.top)); row <= last; row += 1) {
      rows[row]?.push(pixel);
    }
  }
  return rows;
}

function capsuleSpan(capsule: PixelCapsule, y: number): readonly Span[] {
  if (y <= capsule.top || y >= capsule.bottom) return [];
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  for (const [x, centerY] of [capsule.from, capsule.to]) {
    const reach = capsule.radius * capsule.radius - (y - centerY) * (y - centerY);
    if (reach > 0) {
      const half = Math.sqrt(reach);
      start = Math.min(start, x - half);
      end = Math.max(end, x + half);
    }
  }
  const band = bandSpan(capsule, y);
  if (band !== undefined) {
    start = Math.min(start, band[0]);
    end = Math.max(end, band[1]);
  }
  return start < end ? [[start, end]] : [];
}

function bandSpan(capsule: PixelCapsule, y: number): Span | undefined {
  const { from, directionX, directionY, length, radius } = capsule;
  if (length === 0) return undefined;
  const along = solveRange(
    directionX,
    (y - from[1]) * directionY - from[0] * directionX,
    0,
    length,
  );
  const across = solveRange(
    -directionY,
    (y - from[1]) * directionX + from[0] * directionY,
    -radius,
    radius,
  );
  if (along === undefined || across === undefined) return undefined;
  const start = Math.max(along[0], across[0]);
  const end = Math.min(along[1], across[1]);
  return start < end ? [start, end] : undefined;
}

function solveRange(slope: number, offset: number, low: number, high: number): Span | undefined {
  if (slope === 0) {
    return offset >= low && offset <= high
      ? [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY]
      : undefined;
  }
  const first = (low - offset) / slope;
  const second = (high - offset) / slope;
  return [Math.min(first, second), Math.max(first, second)];
}

function flattenPath(path: string): readonly Point[] {
  const tokens = path.match(/[A-Z]|-?\d*\.?\d+/g) ?? [];
  const points: Point[] = [];
  let index = 0;
  const read = (): number => Number(tokens[index++]);
  const readPoint = (): Point => [read(), read()];
  while (index < tokens.length) {
    const command = tokens[index++];
    const current = points.at(-1) ?? [0, 0];
    if (command === "M" && points.length === 0) points.push(readPoint());
    else if (command === "L") points.push(readPoint());
    else if (command === "C")
      points.push(...cubicPoints(current, readPoint(), readPoint(), readPoint()));
    else if (command === "A")
      points.push(...arcPoints(current, read(), read(), read(), read(), read(), readPoint()));
    else throw new StrokeMasterError("UNSUPPORTED_COMMAND");
  }
  return points;
}

function cubicPoints(start: Point, first: Point, second: Point, end: Point): readonly Point[] {
  const hull = distance(start, first) + distance(first, second) + distance(second, end);
  const steps = Math.max(1, Math.ceil(hull / maxSegment));
  return Array.from({ length: steps }, (_, index): Point => {
    const t = (index + 1) / steps;
    const u = 1 - t;
    const weights = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const;
    return [
      weights[0] * start[0] + weights[1] * first[0] + weights[2] * second[0] + weights[3] * end[0],
      weights[0] * start[1] + weights[1] * first[1] + weights[2] * second[1] + weights[3] * end[1],
    ];
  });
}

function arcPoints(
  from: Point,
  rx: number,
  ry: number,
  rotation: number,
  largeArc: number,
  sweep: number,
  to: Point,
): readonly Point[] {
  if (rotation !== 0) throw new StrokeMasterError("ROTATED_ARC");
  const start: Point = [from[0] / rx, from[1] / ry];
  const end: Point = [to[0] / rx, to[1] / ry];
  const halfX = (start[0] - end[0]) / 2;
  const halfY = (start[1] - end[1]) / 2;
  const halfChordSquared = halfX * halfX + halfY * halfY;
  const radius = Math.max(1, Math.sqrt(halfChordSquared));
  const offset =
    (largeArc === sweep ? -1 : 1) *
    Math.sqrt(Math.max(0, (radius * radius - halfChordSquared) / halfChordSquared));
  const arc: Arc = {
    center: [(start[0] + end[0]) / 2 + offset * halfY, (start[1] + end[1]) / 2 - offset * halfX],
    radius,
    turn: sweep === 1 ? 1 : -1,
    rx,
    ry,
  };
  const middle = arcMiddle(arc, start, end);
  return [...bisectArc(arc, start, middle), ...bisectArc(arc, middle, end)].map(([x, y]): Point => [
    x * rx,
    y * ry,
  ]);
}

function bisectArc(arc: Arc, start: Point, end: Point): readonly Point[] {
  const chordX = (end[0] - start[0]) * arc.rx;
  const chordY = (end[1] - start[1]) * arc.ry;
  if (chordX * chordX + chordY * chordY <= maxSegment * maxSegment) return [end];
  const middle = arcMiddle(arc, start, end);
  return [...bisectArc(arc, start, middle), ...bisectArc(arc, middle, end)];
}

function arcMiddle({ center, radius, turn }: Arc, start: Point, end: Point): Point {
  const normalX = turn * (end[1] - start[1]);
  const normalY = -turn * (end[0] - start[0]);
  const length = Math.sqrt(normalX * normalX + normalY * normalY);
  return [center[0] + (radius * normalX) / length, center[1] + (radius * normalY) / length];
}

function distance(first: Point, second: Point): number {
  const dx = second[0] - first[0];
  const dy = second[1] - first[1];
  return Math.sqrt(dx * dx + dy * dy);
}

function union(spans: readonly Span[]): readonly Span[] {
  const merged: [number, number][] = [];
  for (const [start, end] of spans.toSorted((first, second) => first[0] - second[0])) {
    const last = merged.at(-1);
    if (last !== undefined && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

function roundedTileSpans(y: number, size: number): readonly Span[] {
  const radius = size * tileRadiusShare;
  const fromEdge = Math.min(y, size - y);
  if (fromEdge >= radius) return [[0, size]];
  const inset = radius - Math.sqrt(radius * radius - (radius - fromEdge) * (radius - fromEdge));
  return [[inset, size - inset]];
}

function accumulate(coverage: Float64Array, start: number, end: number): void {
  const from = Math.max(0, start);
  const to = Math.min(coverage.length, end);
  for (let column = Math.floor(from); column < to; column += 1) {
    coverage[column] = (coverage[column] ?? 0) + Math.min(to, column + 1) - Math.max(from, column);
  }
}

function header(size: number, colorType: number): Buffer {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(size, 0);
  data.writeUInt32BE(size, 4);
  data.writeUInt8(8, 8);
  data.writeUInt8(colorType, 9);
  return data;
}

function chunk(type: string, data: Buffer): Buffer {
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function hexToRgb(hex: string): number[] {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
}
