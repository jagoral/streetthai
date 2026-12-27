import { designTokens } from "@streetthai/ui";
import { deflateSync } from "node:zlib";
import { logoPaths } from "../src/lib/logo-paths.ts";
import { sharePicture } from "../src/shared-links.ts";

export interface PwaIcon {
  file: string;
  size: number;
  tile: "rounded" | "full-bleed";
  drawing: "full" | "safe-circle" | "pixel";
}

/**
 * Every PNG icon the web app ships from `apps/web/public`. The manifest's `any` icons and the favicons are
 * rounded tiles with transparent corners; the maskable icon and the apple-touch-icon are full-bleed opaque
 * squares that the platform masks itself. The maskable icon uses the smaller `safe-circle` drawing, and the
 * 16px favicon a `pixel` drawing whose ring, ball and stems sit on whole pixels.
 */
export const pwaIcons = [
  { file: "favicon-16x16.png", size: 16, tile: "rounded", drawing: "pixel" },
  { file: "favicon-32x32.png", size: 32, tile: "rounded", drawing: "full" },
  { file: "pwa-192x192.png", size: 192, tile: "rounded", drawing: "full" },
  { file: "pwa-512x512.png", size: 512, tile: "rounded", drawing: "full" },
  { file: "maskable-512x512.png", size: 512, tile: "full-bleed", drawing: "safe-circle" },
  { file: "apple-touch-icon.png", size: 180, tile: "full-bleed", drawing: "full" },
] as const satisfies readonly PwaIcon[];

/**
 * Renders the logo (ADR-0004) as a PNG: a red wave, the white letter standing in it and the red ball in the
 * letter's ring, on a navy ink tile. Rounded tiles have a 12% corner radius and are RGBA; full-bleed tiles
 * are opaque RGB. Coverage is computed analytically per sub-row with arithmetic and square roots only, so the
 * output is anti-aliased and byte-for-byte deterministic on every platform.
 */
export function renderPwaIcon(icon: PwaIcon): Buffer {
  const { size } = icon;
  const rounded = icon.tile === "rounded";
  const layers = icon.drawing === "pixel" ? pixelLayers : pathLayers(size, icon.drawing);
  return paintPng({ width: size, height: size, layers, rounded });
}

/**
 * Renders the picture that a chat shows for a shared link: the tile of the app icon, made wide. The letter stands in the
 * middle square, because many chats cut the picture to it.
 */
export function renderSharePicture(): Buffer {
  const { width, height } = sharePicture;
  return paintPng({
    width,
    height,
    layers: [
      { color: red, spans: spansInShare(wideWave) },
      { color: white, spans: spansInShare(logoPaths.letter) },
      { color: red, spans: spansInShare(logoPaths.ball) },
    ],
    rounded: false,
  });
}

interface Painting {
  width: number;
  height: number;
  layers: readonly Layer[];
  rounded: boolean;
}

function paintPng({ width, height, layers, rounded }: Painting): Buffer {
  const channels = rounded ? 4 : 3;
  const rowLength = 1 + width * channels;
  const raw = Buffer.alloc(rowLength * height);
  for (let row = 0; row < height; row += 1) {
    const tileCoverage = rowCoverage(width, row, (y) =>
      rounded ? roundedTileSpans(y, width) : [[0, width]],
    );
    const painted = layers.map(({ color, spans }) => ({
      color,
      coverage: rowCoverage(width, row, spans),
    }));
    for (let column = 0; column < width; column += 1) {
      const offset = row * rowLength + 1 + column * channels;
      for (let at = 0; at < navy.length; at += 1) {
        let channel = navy[at] ?? 0;
        for (const { color, coverage } of painted) {
          channel += ((color[at] ?? 0) - channel) * (coverage[column] ?? 0);
        }
        raw[offset + at] = Math.round(channel);
      }
      if (rounded) raw[offset + navy.length] = Math.round((tileCoverage[column] ?? 0) * 255);
    }
  }
  return Buffer.concat([
    pngSignature,
    chunk("IHDR", header(width, height, rounded ? rgbaColorType : rgbColorType)),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

type Point = readonly [x: number, y: number];

type Span = readonly [start: number, end: number];

interface Layer {
  color: readonly number[];
  spans: (y: number) => readonly Span[];
}

interface Placement {
  scale: number;
  drop: number;
}

interface Arc {
  center: Point;
  radius: number;
  turn: number;
  rx: number;
  ry: number;
}

const canvas = 120;
const letterCenter = [60, 58] as const satisfies Point;
const placements = {
  full: { letter: { scale: 1, drop: 0 }, wave: { scale: 1, drop: 0 } },
  "safe-circle": { letter: { scale: 76 / 88, drop: 0 }, wave: { scale: 1, drop: -3 } },
} as const satisfies Record<"full" | "safe-circle", Record<"letter" | "wave", Placement>>;
/** The wave of the logo, drawn on to both sides. */
const wideWave =
  "M-70 86 C-40 76 5 74 52 79 C72 84 86 90 101 85 C130 76 160 78 190 84 L190 140 L-70 140 Z";
const shareScale = 5.2;
const letterInShare = [600, 290] as const satisfies Point;
const tileRadiusShare = 0.12;
const subRows = 16;
const maxSegment = 0.3;
const rgbColorType = 2;
const rgbaColorType = 6;

const navy = hexToRgb(designTokens.light.color.foreground);
const white = hexToRgb(designTokens.light.color.primaryForeground);
const red = hexToRgb(designTokens.light.color.brandRed);

const pixelDrawing = [
  "................",
  "................",
  "...www...www....",
  "..wrrrw.wwww....",
  "..wrrrwww..ww...",
  "..wrrrwww..ww...",
  "...wwwww...ww...",
  "....www....ww...",
  "....ww.....ww...",
  "....ww.....ww...",
  "rrrrwwrrrrrwwrrr",
  "rrrrwwrrrrrwwrrr",
  "rrrrwwrrrrrwwrrr",
  "rrrrrrrrrrrrrrrr",
  "rrrrrrrrrrrrrrrr",
  "rrrrrrrrrrrrrrrr",
] as const;

const pixelLayers: readonly Layer[] = [
  { color: white, spans: (y) => pixelSpans("w", y) },
  { color: red, spans: (y) => pixelSpans("r", y) },
];

const logoPathErrors = {
  UNSUPPORTED_COMMAND: "A logo path uses a command other than one leading M, then L, C, A or Z",
  ROTATED_ARC: "A logo path arc has an x-axis rotation, which the flattener does not support",
} as const;

class LogoPathError extends Error {
  constructor(reason: keyof typeof logoPathErrors) {
    super(logoPathErrors[reason]);
    this.name = "LogoPathError";
  }
}

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

function pathLayers(size: number, drawing: keyof typeof placements): readonly Layer[] {
  const { letter, wave } = placements[drawing];
  return [
    { color: red, spans: polygonSpans(placed(logoPaths.wave, size, wave)) },
    { color: white, spans: polygonSpans(placed(logoPaths.letter, size, letter)) },
    { color: red, spans: polygonSpans(placed(logoPaths.ball, size, letter)) },
  ];
}

function placed(path: string, size: number, { scale, drop }: Placement): readonly Point[] {
  const [centerX, centerY] = letterCenter;
  return flattenPath(path).map(([x, y]): Point => [
    ((centerX + (x - centerX) * scale) * size) / canvas,
    ((centerY + (y - centerY) * scale + drop) * size) / canvas,
  ]);
}

function spansInShare(path: string): Layer["spans"] {
  return polygonSpans(flattenPath(path).map(inSharePicture));
}

function inSharePicture([x, y]: Point): Point {
  return [
    letterInShare[0] + (x - letterCenter[0]) * shareScale,
    letterInShare[1] + (y - letterCenter[1]) * shareScale,
  ];
}

/** The edges are kept by the rows that they cross, because most of them are far from the row that is drawn. */
function polygonSpans(points: readonly Point[]): Layer["spans"] {
  const edgesInRow = new Map<number, (readonly [from: Point, to: Point])[]>();
  let from = points.at(-1);
  for (const to of points) {
    if (from !== undefined) {
      const lastRow = Math.floor(Math.max(from[1], to[1]));
      for (let row = Math.floor(Math.min(from[1], to[1])); row <= lastRow; row += 1) {
        const edges = edgesInRow.get(row) ?? [];
        edges.push([from, to]);
        edgesInRow.set(row, edges);
      }
    }
    from = to;
  }
  return (y) => {
    const crossings = (edgesInRow.get(Math.floor(y)) ?? []).flatMap(([start, end]) =>
      start[1] <= y !== end[1] <= y
        ? [start[0] + ((y - start[1]) / (end[1] - start[1])) * (end[0] - start[0])]
        : [],
    );
    crossings.sort((first, second) => first - second);
    return crossings.flatMap((start, index) =>
      index % 2 === 0 ? [[start, crossings[index + 1] ?? start] as const] : [],
    );
  };
}

function pixelSpans(ink: "w" | "r", y: number): readonly Span[] {
  return Array.from(pixelDrawing[Math.floor(y)] ?? "").flatMap((pixel, column) =>
    pixel === ink ? [[column, column + 1] as const] : [],
  );
}

function rowCoverage(size: number, row: number, spans: Layer["spans"]): Float64Array {
  const coverage = new Float64Array(size);
  for (let sub = 0; sub < subRows; sub += 1) {
    for (const [start, end] of spans(row + (sub + 0.5) / subRows)) {
      accumulate(coverage, start, end);
    }
  }
  return coverage.map((total) => total / subRows);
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
    else if (command !== "Z" || index < tokens.length)
      throw new LogoPathError("UNSUPPORTED_COMMAND");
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
  if (rotation !== 0) throw new LogoPathError("ROTATED_ARC");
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

function header(width: number, height: number, colorType: number): Buffer {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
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
