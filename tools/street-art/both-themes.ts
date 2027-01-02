import type { ThemeName } from "../../packages/ui/index.ts";

export interface Shape {
  readonly tag: string;
  readonly attributes: ReadonlyMap<string, string>;
  readonly shapes: readonly Shape[];
}

/**
 * The drawings of both themes as the text of one SVG file with the symbol `picture`. A shape that both have
 * stands once, and a colour that changes is a variable with both colours in it. A shape that only one theme
 * has is hidden in the other. The page chooses with two variables: `--street-day` is `initial` by day and
 * empty in the evening, and `--street-night` the other way round, so exactly one of the two values in a
 * variable remains.
 */
export function mergeThemes(light: string, dark: string): string {
  const before = merged.get(light)?.get(dark);
  if (before !== undefined) return before;
  const now = mergedNow(light, dark);
  merged.set(light, new Map(merged.get(light)).set(dark, now));
  return now;
}

const merged = new Map<string, ReadonlyMap<string, string>>();

function mergedNow(light: string, dark: string): string {
  const [day, night] = [parseDrawing(light), parseDrawing(dark)];
  const viewBox = day.attributes.get("viewBox");
  if (viewBox === undefined || viewBox !== night.attributes.get("viewBox")) {
    throw new DrawingError("both themes need the same viewBox");
  }
  const names = new Map<string, string>();
  const variable: NameValues = (inLight, inDark) => {
    const both = `var(--street-day,${inLight})var(--street-night,${inDark})`;
    const name = names.get(both) ?? `--${columnLetters(names.size)}`;
    names.set(both, name);
    return `var(${name})`;
  };
  const drawing = mergeLists(day.shapes, night.shapes)
    .shapes.map((shape) => written(shape, variable))
    .join("");
  const style = [...names].map(([both, name]) => `${name}:${both}`).join(";");
  const overflow = day.attributes.get("overflow");
  const goesOn = overflow === undefined ? "" : ` overflow="${overflow}"`;
  const symbol = `<symbol id="picture" viewBox="${viewBox}"${goesOn}><g style="${style}">${drawing}</g></symbol>`;
  return `<svg xmlns="http://www.w3.org/2000/svg">${symbol}</svg>\n`;
}

/** Reads one whole `<svg>`, and refuses text and groups that are left open. */
export function parseDrawing(svg: string): Shape {
  const before = parsed.get(svg);
  if (before !== undefined) return before;
  const now = parsedNow(svg);
  parsed.set(svg, now);
  return now;
}

const parsed = new Map<string, Shape>();

function parsedNow(svg: string): Shape {
  const root: OpenShape = { tag: "", attributes: new Map(), shapes: [] };
  const open = [root];
  let end = 0;
  for (const match of svg.matchAll(element)) {
    const [whole, closes, tag = "", attributes = "", isAlone] = match;
    if (svg.slice(end, match.index).trim() !== "") {
      throw new DrawingError(`it has text or a broken element before ${whole}`);
    }
    end = match.index + whole.length;
    if (closes === "/") {
      if (open.pop()?.tag !== tag) throw new DrawingError(`a <${tag}> is not closed in its place`);
      continue;
    }
    const pairs = [...attributes.matchAll(attribute)].map(
      ([, name = "", value = ""]) => [name, value] as const,
    );
    const shape: OpenShape = { tag, attributes: new Map(pairs), shapes: [] };
    open.at(-1)?.shapes.push(shape);
    if (isAlone !== "/") open.push(shape);
  }
  const [drawing, ...more] = root.shapes;
  if (open.length !== 1) throw new DrawingError(`a <${open.at(-1)?.tag}> is not closed`);
  if (drawing?.tag !== "svg" || more.length > 0 || svg.slice(end).trim() !== "") {
    throw new DrawingError("it is not one whole <svg>");
  }
  return drawing;
}

export class DrawingError extends Error {
  constructor(reason: string) {
    super(`The drawing cannot be read: ${reason}`);
    this.name = "DrawingError";
  }
}

const element = /<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g;
const attribute = /([\w:-]+)="([^"]*)"/g;
const colour = /^#[0-9a-f]{3,8}$/i;

interface OpenShape extends Shape {
  readonly shapes: OpenShape[];
}

interface Pair {
  readonly light: string;
  readonly dark: string;
}

interface MergedShape {
  readonly tag: string;
  readonly attributes: readonly (readonly [string, string | Pair])[];
  readonly shapes: readonly MergedShape[];
  readonly only?: ThemeName;
}

interface MergedList {
  readonly shapes: readonly MergedShape[];
  readonly sharedCount: number;
}

interface MergedPair {
  readonly shape: MergedShape;
  readonly sharedCount: number;
}

type NameValues = (inLight: string, inDark: string) => string;

function mergeLists(light: readonly Shape[], dark: readonly Shape[]): MergedList {
  const pairs = light.map((one) => dark.map((other) => mergeIfOnlyColoursDiffer(one, other)));
  const mostShared = light.map(() => dark.map(() => 0));
  const mostSharedFrom = (i: number, j: number) => mostShared[i]?.[j] ?? 0;
  const withPair = (i: number, j: number) => {
    const pair = pairs[i]?.[j];
    return pair === undefined ? -1 : pair.sharedCount + mostSharedFrom(i + 1, j + 1);
  };
  for (let i = light.length - 1; i >= 0; i--) {
    for (let j = dark.length - 1; j >= 0; j--) {
      const row = mostShared[i];
      if (row)
        row[j] = Math.max(mostSharedFrom(i + 1, j), mostSharedFrom(i, j + 1), withPair(i, j));
    }
  }
  const shapes: MergedShape[] = [];
  let [i, j] = [0, 0];
  while (i < light.length || j < dark.length) {
    const [one, other, pair] = [light[i], dark[j], pairs[i]?.[j]];
    if (pair !== undefined && withPair(i, j) === mostSharedFrom(i, j)) {
      shapes.push(pair.shape);
      i++;
      j++;
    } else if (
      one &&
      (other === undefined || mostSharedFrom(i + 1, j) >= mostSharedFrom(i, j + 1))
    ) {
      shapes.push({ ...asMerged(one), only: "light" });
      i++;
    } else if (other) {
      shapes.push({ ...asMerged(other), only: "dark" });
      j++;
    }
  }
  return { shapes, sharedCount: mostSharedFrom(0, 0) };
}

function mergeIfOnlyColoursDiffer(light: Shape, dark: Shape): MergedPair | undefined {
  if (light.tag !== dark.tag || light.attributes.size !== dark.attributes.size) return undefined;
  const attributes: [string, string | Pair][] = [];
  for (const [name, value] of light.attributes) {
    const other = dark.attributes.get(name);
    if (other === undefined) return undefined;
    if (value === other) attributes.push([name, value]);
    else if (colour.test(value) && colour.test(other)) {
      attributes.push([name, { light: value, dark: other }]);
    } else return undefined;
  }
  const { shapes, sharedCount } = mergeLists(light.shapes, dark.shapes);
  return { shape: { tag: light.tag, attributes, shapes }, sharedCount: sharedCount + 1 };
}

function asMerged({ tag, attributes, shapes }: Shape): MergedShape {
  return { tag, attributes: [...attributes], shapes: shapes.map(asMerged) };
}

function written({ tag, attributes, shapes, only }: MergedShape, variable: NameValues): string {
  const own = attributes.map(
    ([name, value]) =>
      ` ${name}="${typeof value === "string" ? value : variable(value.light, value.dark)}"`,
  );
  const start = `<${tag}${own.join("")}${displayIn(only, variable)}`;
  if (shapes.length === 0) return `${start}/>`;
  return `${start}>${shapes.map((shape) => written(shape, variable)).join("")}</${tag}>`;
}

function displayIn(only: ThemeName | undefined, variable: NameValues): string {
  if (only === undefined) return "";
  return ` display="${only === "light" ? variable("inline", "none") : variable("none", "inline")}"`;
}

function columnLetters(index: number): string {
  const last = String.fromCharCode(97 + (index % 26));
  return index < 26 ? last : columnLetters(Math.floor(index / 26) - 1) + last;
}
