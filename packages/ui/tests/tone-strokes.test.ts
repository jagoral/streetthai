import { describe, expect, test } from "vitest";
import {
  phraseSizes,
  tones,
  toneStrokeCurve,
  toneStrokePath,
  toneStrokePoint,
  toneStrokeTop,
  type Tone,
} from "../index.ts";

const steps = Array.from({ length: 101 }, (_, index) => index / 100);

const paperLargeStrokes = {
  mid: { start: 143.1, middle: 143.1, end: 144.2, top: 143 },
  low: { start: 163.9, middle: 182.7, end: 195.1, top: 163.9 },
  falling: { start: 109.8, middle: 95.3, end: 178.5, top: 89.2 },
  high: { start: 128.6, middle: 120.3, end: 93.2, top: 93.2 },
  rising: { start: 170.2, middle: 193.1, end: 114, top: 114 },
} as const satisfies Record<Tone, Record<"start" | "middle" | "end" | "top", number>>;
const paperLarge = { high: 104, strokesTop: 89 };

describe("tone strokes", () => {
  test.each(tones)("the %s stroke follows Paper's drawing from start to end", (tone) => {
    const paper = paperLargeStrokes[tone];

    expect(toneStrokePoint(tone, 0).x).toBe(0);
    expect(toneStrokePoint(tone, 0.5).x).toBe(0.5);
    expect(toneStrokePoint(tone, 1).x).toBe(1);
    expectWithinOnePixel(paperLargeY(toneStrokePoint(tone, 0).y), paper.start);
    expectWithinOnePixel(paperLargeY(toneStrokePoint(tone, 0.5).y), paper.middle);
    expectWithinOnePixel(paperLargeY(toneStrokePoint(tone, 1).y), paper.end);
    expectWithinOnePixel(paperLargeY(toneStrokeTop(tone)), paper.top);
  });

  test("each tone moves its own way", () => {
    expect(Math.abs(end("mid") - start("mid"))).toBeLessThan(0.02);
    expect(start("low")).toBeLessThan(middle("low"));
    expect(middle("low")).toBeLessThan(end("low"));
    expect(middle("falling")).toBeLessThan(start("falling"));
    expect(start("falling")).toBeLessThan(end("falling"));
    expect(end("high")).toBeLessThan(middle("high"));
    expect(middle("high")).toBeLessThan(start("high"));
    expect(middle("rising")).toBeGreaterThan(start("rising"));
    expect(end("rising")).toBeLessThan(start("rising"));
  });

  test("the curve of a tone draws its path", () => {
    for (const tone of tones) {
      const [start, bend, end] = toneStrokeCurve(tone).map(({ x, y }) => `${x} ${y}`);
      expect(toneStrokePath(tone)).toBe(`M${start}Q${bend} ${end}`);
    }
  });

  test("five shapes stand at five heights, highest first: falling, high, rising, mid, low", () => {
    expect(new Set(tones.map(toneStrokePath)).size).toBe(tones.length);
    expect(tones.toSorted((a, b) => toneStrokeTop(a) - toneStrokeTop(b))).toEqual([
      "falling",
      "high",
      "rising",
      "mid",
      "low",
    ]);
  });

  test.each(Object.entries(phraseSizes))(
    "at %s size every stroke stays below its word and inside its row",
    (_, size) => {
      for (const tone of tones) {
        const wordBottom = size.wordsTop + size.wordLineHeight;
        const inkTop = size.strokesTop + toneStrokeTop(tone) * size.high - size.stroke / 2;
        const lowest = Math.max(...steps.map((step) => toneStrokePoint(tone, step).y));

        expect(inkTop).toBeGreaterThan(wordBottom);
        expect(size.strokesTop + lowest * size.high + size.stroke / 2).toBeLessThanOrEqual(
          size.rowHeight,
        );
      }
    },
  );
});

function expectWithinOnePixel(actual: number, expected: number): void {
  expect(Math.abs(actual - expected)).toBeLessThan(1);
}

function start(tone: Tone): number {
  return toneStrokePoint(tone, 0).y;
}

function middle(tone: Tone): number {
  return toneStrokePoint(tone, 0.5).y;
}

function end(tone: Tone): number {
  return toneStrokePoint(tone, 1).y;
}

function paperLargeY(y: number): number {
  return paperLarge.strokesTop + y * paperLarge.high;
}

test.each(tones)("a %s stroke cut short follows the same line up to the ball", (tone) => {
  for (const progress of [0.25, 0.6, 1]) {
    const [startY, controlX, controlY, endX, endY] = pathNumbers(toneStrokePath(tone, progress));
    const ball = toneStrokePoint(tone, progress);
    const halfway = toneStrokePoint(tone, progress / 2);

    expect([endX, endY]).toEqual([ball.x, ball.y]);
    expect(controlX / 2 + endX / 4).toBeCloseTo(halfway.x, 10);
    expect(startY / 4 + controlY / 2 + endY / 4).toBeCloseTo(halfway.y, 10);
  }
});

function pathNumbers(path: string): [number, number, number, number, number] {
  const match = /^M0 (\S+)Q(\S+) (\S+) (\S+) (\S+)$/.exec(path);
  if (match === null) throw new Error(`${path} is not one curve`);
  const [, startY, controlX, controlY, endX, endY] = match;
  return [Number(startY), Number(controlX), Number(controlY), Number(endX), Number(endY)];
}
