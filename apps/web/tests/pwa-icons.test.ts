import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { designTokens } from "@streetthai/ui";
import { expect, test } from "vitest";
import { markToPixel, pwaIcons, renderPwaIcon } from "../scripts/pwa-icons.ts";

const publicDir = new URL("../public/", import.meta.url);
const maskableSafeRadiusShare = 0.4;

test("public ships Android, maskable and the 180px apple-touch-icon PNGs at their sizes", () => {
  const shipped = readdirSync(publicDir)
    .filter((file) => file.endsWith(".png"))
    .toSorted()
    .map((file) => {
      const png = readFileSync(new URL(file, publicDir));
      return [file, png.readUInt32BE(16), png.readUInt32BE(20)];
    });

  expect(shipped).toEqual([
    ["apple-touch-icon.png", 180, 180],
    ["maskable-512x512.png", 512, 512],
    ["pwa-192x192.png", 192, 192],
    ["pwa-512x512.png", 512, 512],
  ]);
});

test("every committed PWA icon matches the deterministic render of its size", () => {
  for (const icon of pwaIcons) {
    const committed = decode(readFileSync(new URL(icon.file, publicDir)));
    const rendered = decode(renderPwaIcon(icon));
    assert.ok(
      committed.pixels.equals(rendered.pixels),
      `${icon.file} is stale; run bun run pwa:icons`,
    );
  }
});

test.each(pwaIcons.filter((icon) => icon.tile === "rounded"))(
  "$file is a rounded navy tile with transparent corners",
  (icon) => {
    const image = decode(renderPwaIcon(icon));
    const edge = Math.round(icon.size * 0.06);

    expect(image.channels).toBe(4);
    expect(image.pixel(0, 0)[3]).toBe(0);
    expect(image.pixel(icon.size - 1, icon.size - 1)[3]).toBe(0);
    expect(image.pixel(icon.size / 2, edge)).toEqual([
      ...hexToRgb(designTokens.light.color.foreground),
      255,
    ]);
  },
);

test.each(pwaIcons.filter((icon) => icon.tile === "full-bleed"))(
  "$file is an opaque full-bleed navy square",
  (icon) => {
    const image = decode(renderPwaIcon(icon));

    expect(image.channels).toBe(3);
    expect(image.pixel(0, 0)).toEqual(hexToRgb(designTokens.light.color.foreground));
  },
);

test("the icon draws the loop mark: one low-tone line, open at the bottom and where the vowel rises out", () => {
  const size = 512;
  const image = decode(renderPwaIcon({ file: "test.png", size, tile: "full-bleed" }));
  const at = (point: readonly [number, number]) => image.pixel(...markToPixel(size, point));
  const mark = hexToRgb(designTokens.dark.tone.low);
  const tile = hexToRgb(designTokens.light.color.foreground);

  expect(at([151, 293])).toEqual(mark);
  expect(at([139.75, -180])).toEqual(mark);
  expect(at([340, 293])).toEqual(tile);
  expect(at([199, -86])).toEqual(tile);
});

test("the maskable icon keeps every mark pixel inside the 80% safe circle", () => {
  const icon = pwaIcons.find(
    (candidate) => candidate.tile === "full-bleed" && candidate.size === 512,
  );
  expect(icon).toBeDefined();
  if (icon === undefined) return;
  const image = decode(renderPwaIcon(icon));
  const background = hexToRgb(designTokens.light.color.foreground).join();
  const center = icon.size / 2;
  let farthest = 0;
  for (let y = 0; y < icon.size; y += 1) {
    for (let x = 0; x < icon.size; x += 1) {
      if (image.pixel(x, y).join() !== background) {
        farthest = Math.max(farthest, Math.hypot(x + 0.5 - center, y + 0.5 - center));
      }
    }
  }

  expect(farthest).toBeLessThanOrEqual(icon.size * maskableSafeRadiusShare);
});

interface DecodedPng {
  channels: number;
  pixels: Buffer;
  pixel: (x: number, y: number) => number[];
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

function hexToRgb(hex: string): number[] {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
}
