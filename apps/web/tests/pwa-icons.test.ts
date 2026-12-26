import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { designTokens } from "@streetthai/ui";
import { expect, test } from "vitest";
import { pwaIcons, renderPwaIcon, renderSharePicture, type PwaIcon } from "../scripts/pwa-icons.ts";
import { sharePicture } from "../src/shared-links.ts";

const publicDir = new URL("../public/", import.meta.url);
const maskableSafeRadiusShare = 0.4;
const navy = hexToRgb(designTokens.light.color.foreground);
const white = hexToRgb(designTokens.light.color.primaryForeground);
const red = hexToRgb(designTokens.light.color.brandRed);

test("public ships favicon, Android, maskable and the 180px apple-touch-icon PNGs at their sizes", () => {
  const shipped = readdirSync(publicDir)
    .filter((file) => file.endsWith(".png"))
    .toSorted()
    .map((file) => {
      const png = readFileSync(new URL(file, publicDir));
      return [file, png.readUInt32BE(16), png.readUInt32BE(20)];
    });

  expect(shipped).toEqual([
    ["apple-touch-icon.png", 180, 180],
    ["favicon-16x16.png", 16, 16],
    ["favicon-32x32.png", 32, 32],
    ["maskable-512x512.png", 512, 512],
    ["pwa-192x192.png", 192, 192],
    ["pwa-512x512.png", 512, 512],
    ["share-picture.png", 1200, 630],
  ]);
});

test.each(pwaIcons)("the committed $file matches the deterministic render of its size", (icon) => {
  const committed = decode(readFileSync(new URL(icon.file, publicDir)));
  const rendered = drawn(icon);
  assert.ok(
    committed.pixels.equals(rendered.pixels),
    `${icon.file} is stale; run bun run pwa:icons`,
  );
});

test("the picture of a shared link matches its render, and the letter stands in its middle square", () => {
  const file = readFileSync(new URL(sharePicture.file, publicDir));
  const committed = decode(file);
  assert.ok(
    committed.pixels.equals(decode(renderSharePicture()).pixels),
    `${sharePicture.file} is stale; run bun run pwa:icons`,
  );
  expect(file.length).toBeLessThan(60_000);
  const { width, height } = sharePicture;
  const columns: number[] = [];
  for (let y = 0; y < height; y += 6) {
    for (let x = 0; x < width; x += 2) {
      if (committed.pixel(x, y).every((channel, at) => channel === white[at])) columns.push(x);
    }
  }
  expect(Math.min(...columns)).toBeGreaterThan((width - height) / 2);
  expect(Math.max(...columns)).toBeLessThan((width + height) / 2);
});

test.each(pwaIcons.filter((icon) => icon.tile === "rounded" && icon.drawing !== "pixel"))(
  "$file is a rounded navy tile with transparent corners",
  (icon) => {
    const image = drawn(icon);
    const edge = Math.round(icon.size * 0.06);

    expect(image.channels).toBe(4);
    expect(image.pixel(0, 0)[3]).toBe(0);
    expect(image.pixel(icon.size - 1, icon.size - 1)[3]).toBe(0);
    expect(image.pixel(icon.size / 2, edge)).toEqual([...navy, 255]);
  },
);

test.each(pwaIcons.filter((icon) => icon.tile === "full-bleed"))(
  "$file is an opaque full-bleed navy square",
  (icon) => {
    const image = drawn(icon);

    expect(image.channels).toBe(3);
    expect(image.pixel(0, 0)).toEqual(navy);
  },
);

test.each(pwaIcons.filter((icon) => icon.drawing === "full"))(
  "$file draws the red ball in the white letter's ring, both feet in the red wave",
  (icon) => {
    const image = drawn(icon);
    const at = (x: number, y: number) =>
      image.pixel((x * icon.size) / 120, (y * icon.size) / 120).slice(0, 3);

    expect(at(35, 42)).toEqual(red);
    expect(at(19, 42)).toEqual(white);
    expect(at(46, 70)).toEqual(white);
    expect(at(95, 70)).toEqual(white);
    expect(at(71, 62)).toEqual(navy);
    expect(at(46, 88)).toEqual(white);
    expect(at(95, 88)).toEqual(white);
    expect(at(28, 90)).toEqual(red);
    expect(at(71, 95)).toEqual(red);
    expect(at(110, 90)).toEqual(red);
  },
);

test("the 16px favicon keeps a whole-pixel ring, ball and stems", () => {
  const icon = pwaIcons.find((candidate) => candidate.drawing === "pixel");
  assert.ok(icon);
  const image = drawn(icon);
  const rows = Array.from({ length: icon.size }, (_, y) =>
    Array.from({ length: icon.size }, (__, x) => inkName(image.pixel(x, y).slice(0, 3))).join(""),
  );

  expect(image.pixel(0, 0)[3]).toBeLessThan(255);
  expect(rows).toEqual([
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
  ]);
});

test("the maskable icon keeps the letter and ball inside the 80% safe circle", () => {
  const icon = pwaIcons.find((candidate) => candidate.drawing === "safe-circle");
  assert.ok(icon);
  const image = drawn(icon);
  const center = icon.size / 2;
  let farthest = 0;
  for (let y = 0; y < icon.size; y += 1) {
    for (let x = 0; x < icon.size; x += 1) {
      if (image.pixel(x, y).every((channel, at) => channel === white[at])) {
        farthest = Math.max(farthest, Math.hypot(x + 0.5 - center, y + 0.5 - center));
      }
    }
  }

  expect(farthest).toBeGreaterThan(0);
  expect(farthest).toBeLessThanOrEqual(icon.size * maskableSafeRadiusShare);
});

interface DecodedPng {
  channels: number;
  pixels: Buffer;
  pixel: (x: number, y: number) => number[];
}

const drawings = new Map<PwaIcon, DecodedPng>();

/** Draws an icon once for all tests, because the drawing is the same each time. */
function drawn(icon: PwaIcon): DecodedPng {
  const image = drawings.get(icon) ?? decode(renderPwaIcon(icon));
  drawings.set(icon, image);
  return image;
}

function decode(png: Buffer): DecodedPng {
  const width = png.readUInt32BE(16);
  const channels = png.readUInt8(25) === 6 ? 4 : 3;
  const dataStart = png.indexOf("IDAT") + 4;
  const raw = inflateSync(png.subarray(dataStart, dataStart + png.readUInt32BE(dataStart - 8)));
  const rowLength = 1 + width * channels;
  const rows: Buffer[] = [];
  for (let row = 0; row + rowLength <= raw.length; row += rowLength) {
    expect(raw[row], "rows use the None filter").toBe(0);
    rows.push(raw.subarray(row + 1, row + rowLength));
  }
  const pixels = Buffer.concat(rows);
  return {
    channels,
    pixels,
    pixel: (x, y) => {
      const offset = (Math.floor(y) * width + Math.floor(x)) * channels;
      return [...pixels.subarray(offset, offset + channels)];
    },
  };
}

function inkName(pixel: number[]): string {
  if (pixel.join() === white.join()) return "w";
  return pixel.join() === red.join() ? "r" : ".";
}

function hexToRgb(hex: string): number[] {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
}
