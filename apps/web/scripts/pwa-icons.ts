import { designTokens } from "@streetthai/ui";
import { deflateSync } from "node:zlib";

export type PwaIcon = {
  file: string;
  size: number;
  tile: "rounded" | "full-bleed";
};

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
 * Logo D, the sliced speech bubble (ADR-0004): brand red cap and tail around a brand navy band, with true
 * gaps between the slices.
 */
export const logoColors = { red: "#ce1212", navy: "#172b44" } as const;

/**
 * Renders Logo D on a page-background tile as a PNG: the 96-unit mark fills 70% of the canvas, centred,
 * which keeps it inside the 80% maskable safe circle. Rounded tiles have a 12% corner radius and are RGBA;
 * full-bleed tiles are opaque RGB. Coverage is computed analytically per sub-row, so the output is
 * anti-aliased and byte-for-byte deterministic.
 */
export function renderPwaIcon(icon: PwaIcon): Buffer {
  const { size } = icon;
  const rounded = icon.tile === "rounded";
  const tile = hexToRgb(designTokens.light.color.background);
  const layers = [
    { color: hexToRgb(logoColors.red), spans: capSpans },
    { color: hexToRgb(logoColors.navy), spans: bandSpans },
    { color: hexToRgb(logoColors.red), spans: tailSpans },
  ];
  const channels = rounded ? 4 : 3;
  const rowLength = 1 + size * channels;
  const raw = Buffer.alloc(rowLength * size);
  const scale = (size * markShare) / markUnits;
  const offset = (size * (1 - markShare)) / 2;
  for (let row = 0; row < size; row += 1) {
    const tileCoverage = new Float64Array(size);
    const rowLayers = layers.map((layer) => ({ ...layer, coverage: new Float64Array(size) }));
    for (let sub = 0; sub < subRows; sub += 1) {
      const y = row + (sub + 0.5) / subRows;
      for (const [start, end] of rounded ? roundedTileSpans(y, size) : [[0, size] as const]) {
        accumulate(tileCoverage, start, end);
      }
      for (const layer of rowLayers) {
        for (const [start, end] of layer.spans((y - offset) / scale)) {
          accumulate(layer.coverage, start * scale + offset, end * scale + offset);
        }
      }
    }
    for (let column = 0; column < size; column += 1) {
      let color = tile;
      for (const layer of rowLayers) {
        const coverage = (layer.coverage[column] ?? 0) / subRows;
        color = color.map((channel, at) => channel + ((layer.color[at] ?? 0) - channel) * coverage);
      }
      const pixel = color.map(Math.round);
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

type Span = readonly [start: number, end: number];

type Point = readonly [x: number, y: number];

const markUnits = 96;
const markShare = 0.7;
const tileRadiusShare = 0.12;
const subRows = 16;
const bubble = { x: 48, y: 47, radius: 36 } as const;
const capBottom = 23;
const bandTop = 35;
const bandBottom = 59;
const tailTop = 71;
const tailPolygon: readonly Point[] = [
  [21.17, 71],
  [28.98, 77.56],
  [17.83, 83.5],
  ...quadratic([17.83, 83.5], [15, 85], [16.29, 82.07], 16),
];
const rgbColorType = 2;
const rgbaColorType = 6;

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

function capSpans(y: number): readonly Span[] {
  return y <= capBottom ? bubbleSpan(y) : [];
}

function bandSpans(y: number): readonly Span[] {
  return y >= bandTop && y <= bandBottom ? bubbleSpan(y) : [];
}

function tailSpans(y: number): readonly Span[] {
  return union([...(y >= tailTop ? bubbleSpan(y) : []), ...polygonSpans(tailPolygon, y)]);
}

function bubbleSpan(y: number): readonly Span[] {
  const dy = y - bubble.y;
  if (Math.abs(dy) >= bubble.radius) return [];
  const half = Math.sqrt(bubble.radius ** 2 - dy ** 2);
  return [[bubble.x - half, bubble.x + half]];
}

function polygonSpans(polygon: readonly Point[], y: number): readonly Span[] {
  const crossings: number[] = [];
  polygon.forEach(([x1, y1], index) => {
    const [x2, y2] = polygon[(index + 1) % polygon.length] ?? [x1, y1];
    if (y1 <= y !== y2 <= y) crossings.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
  });
  crossings.sort((first, second) => first - second);
  const spans: Span[] = [];
  for (let index = 0; index + 1 < crossings.length; index += 2) {
    spans.push([crossings[index] ?? 0, crossings[index + 1] ?? 0]);
  }
  return spans;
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
  const inset = radius - Math.sqrt(radius ** 2 - (radius - fromEdge) ** 2);
  return [[inset, size - inset]];
}

function quadratic(start: Point, control: Point, end: Point, steps: number): readonly Point[] {
  return Array.from({ length: steps }, (_, index) => {
    const t = (index + 1) / steps;
    const u = 1 - t;
    return [
      u * u * start[0] + 2 * u * t * control[0] + t * t * end[0],
      u * u * start[1] + 2 * u * t * control[1] + t * t * end[1],
    ] as const;
  });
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
