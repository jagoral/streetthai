import { gzipSync } from "node:zlib";
import { designTokens, type ThemeName } from "../../packages/ui/index.ts";
import { DrawingError, mergeThemes, parseDrawing, type Shape } from "./both-themes.ts";
import type { Drawing } from "./drawings.ts";

/** One sentence for each rule of the README that a machine can check and the drawing breaks. */
export function faultsOf({ file, size, draw }: Drawing): readonly string[] {
  const [light, dark] = [draw("light"), draw("dark")];
  try {
    const { length } = gzipSync(mergeThemes(light, dark), { level: 9 });
    return [
      ...faultsInTheme(parseDrawing(light), "light", size),
      ...faultsInTheme(parseDrawing(dark), "dark", size),
      ...(light === dark ? ["it is the same in light and dark"] : []),
      ...(length > size.maxCompressedBytes
        ? [`it has ${length} bytes compressed, more than ${size.maxCompressedBytes}`]
        : []),
    ].map((fault) => `${file}: ${fault}`);
  } catch (error) {
    if (error instanceof DrawingError) return [`${file}: ${error.message}`];
    throw error;
  }
}

const leastLabDistanceToTone = 18;
const tonesUnlikeText = ["low", "falling", "high", "rising"] as const;
const allowedShapes: ReadonlySet<string> = new Set([
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
]);
const refusedAttributes: ReadonlySet<string> = new Set(["id", "class", "style"]);
const hexColour = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}(?:[0-9a-f]{2})?)$/i;

function faultsInTheme(
  drawing: Shape,
  theme: ThemeName,
  { width, height }: Drawing["size"],
): readonly string[] {
  const inside = drawing.shapes.flatMap((shape) => [...shapesIn(shape)]);
  const values = inside.flatMap(({ attributes }) => [...attributes]);
  const paints = values.flatMap(([name, value]) =>
    (name === "fill" || name === "stroke") && value !== "none" ? [value] : [],
  );
  const [, , boxWidth = 0, boxHeight = 1] = (drawing.attributes.get("viewBox") ?? "")
    .split(" ")
    .map(Number);
  const isOtherShape = Math.abs(boxWidth / boxHeight - width / height) > 0.02;
  return [
    ...(isOtherShape ? [`its viewBox has not the shape of ${width} x ${height}`] : []),
    ...inside.flatMap(({ tag }) => (allowedShapes.has(tag) ? [] : [`<${tag}> is not allowed`])),
    ...values.flatMap(([name, value]) => [
      ...(refusedAttributes.has(name) ? [`${name}="${value}" is not allowed`] : []),
      ...(/NaN|undefined|Infinity|url\(/.test(value) ? [`${name}="${value}" is broken`] : []),
    ]),
    ...[...new Set(paints)].flatMap((colour) =>
      hexColour.test(colour)
        ? tonesUnlikeText
            .filter((tone) => isNear(sixDigits(colour), designTokens[theme].tone[tone]))
            .map((tone) => `${colour} looks like the ${tone} tone in ${theme}`)
        : [`${colour} is no colour in hex, so nobody can measure it`],
    ),
  ];
}

function sixDigits(hex: string): string {
  return hex.length === 4 ? hex.replaceAll(/[0-9a-f]/gi, "$&$&") : hex.slice(0, 7);
}

function isNear(colour: string, tone: string): boolean {
  return labDistance(colour, tone) < leastLabDistanceToTone;
}

function* shapesIn(shape: Shape): Generator<Shape> {
  yield shape;
  for (const inner of shape.shapes) yield* shapesIn(inner);
}

function labDistance(one: string, other: string): number {
  const [a, b] = [lab(one), lab(other)];
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

interface Lab {
  readonly l: number;
  readonly a: number;
  readonly b: number;
}

export function lab(hex: string): Lab {
  const linear = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const [red, green, blue] = [linear(1), linear(3), linear(5)];
  const x = curve((0.4124 * red + 0.3576 * green + 0.1805 * blue) / 0.95047);
  const y = curve(0.2126 * red + 0.7152 * green + 0.0722 * blue);
  const z = curve((0.0193 * red + 0.1192 * green + 0.9505 * blue) / 1.08883);
  return { l: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

function curve(t: number): number {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
}
