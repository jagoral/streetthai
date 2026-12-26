import { parseDrawings, type DrawingTexts } from "./street-drawings.parse.ts";

/** A drawing as shapes that a canvas paints at any size. */
export type Drawing = readonly Shape[];

export interface Shape {
  readonly path: Path2D;
  readonly fill: string | null;
  readonly stroke: string | null;
  readonly width: number;
}

export interface StreetDrawings {
  readonly lots: readonly Drawing[];
  readonly things: Readonly<Record<Thing, Drawing>>;
  readonly heads: Readonly<Record<keyof DrawingTexts["heads"], Drawing>>;
}

export type Thing = Exclude<keyof DrawingTexts, "lots" | "heads">;

export class StreetDrawingsError extends Error {
  constructor(options?: ErrorOptions) {
    super("The drawings of the street could not be loaded.", options);
    this.name = "StreetDrawingsError";
  }
}

export async function loadDrawings(url: string): Promise<StreetDrawings> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new StreetDrawingsError();
    const texts = parseDrawings(await response.json());
    const { lots, heads, tuk, scooter, cart, duck, stool, palm, cloud, pole } = texts;
    const { mango, banana, tee } = texts;
    return {
      lots: lots.map(drawingOf),
      things: {
        tuk: drawingOf(tuk),
        scooter: drawingOf(scooter),
        cart: drawingOf(cart),
        duck: drawingOf(duck),
        stool: drawingOf(stool),
        palm: drawingOf(palm),
        cloud: drawingOf(cloud),
        pole: drawingOf(pole),
        mango: drawingOf(mango),
        banana: drawingOf(banana),
        tee: drawingOf(tee),
      },
      heads: {
        cat: drawingOf(heads.cat),
        elephant: drawingOf(heads.elephant),
        dog: drawingOf(heads.dog),
      },
    };
  } catch (cause) {
    throw new StreetDrawingsError({ cause });
  }
}

export function paint(context: CanvasRenderingContext2D, drawing: Drawing): void {
  for (const { path, fill, stroke, width } of drawing) {
    if (fill !== null) {
      context.fillStyle = fill;
      context.fill(path);
    }
    if (stroke !== null) {
      context.strokeStyle = stroke;
      context.lineWidth = width;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.stroke(path);
    }
  }
}

function drawingOf(svg: string): Drawing {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
  const root = new DOMParser().parseFromString(markup, "image/svg+xml").documentElement;
  return shapesIn(root, new DOMMatrix());
}

function shapesIn(parent: Element, place: DOMMatrix): readonly Shape[] {
  return [...parent.children].flatMap((element) => {
    const here = place.multiply(matrixOf(element.getAttribute("transform") ?? ""));
    if (element.tagName === "g") return shapesIn(element, here);
    const path = new Path2D();
    path.addPath(outlineOf(element), here);
    const fill = element.getAttribute("fill");
    return [
      {
        path,
        fill: fill === "none" ? null : fill,
        stroke: element.getAttribute("stroke"),
        width: numberOf(element, "stroke-width") * Math.hypot(here.a, here.b),
      },
    ];
  });
}

function outlineOf(element: Element): Path2D {
  if (element.tagName === "path") return new Path2D(element.getAttribute("d") ?? "");
  const outline = new Path2D();
  const at = (name: string) => numberOf(element, name);
  if (element.tagName === "circle") outline.arc(at("cx"), at("cy"), at("r"), 0, Math.PI * 2);
  if (element.tagName === "ellipse")
    outline.ellipse(at("cx"), at("cy"), at("rx"), at("ry"), 0, 0, Math.PI * 2);
  if (element.tagName === "rect")
    outline.roundRect(at("x"), at("y"), at("width"), at("height"), at("rx"));
  return outline;
}

function numberOf(element: Element, name: string): number {
  return Number(element.getAttribute(name) ?? 0);
}

function matrixOf(transform: string): DOMMatrix {
  const matrix = new DOMMatrix();
  for (const [, kind, numbers = ""] of transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [first = 0, second, third = 0] = numbers
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (kind === "translate") matrix.translateSelf(first, second ?? 0);
    if (kind === "scale") matrix.scaleSelf(first, second ?? first);
    if (kind === "rotate") {
      matrix.translateSelf(second ?? 0, third);
      matrix.rotateSelf(first);
      matrix.translateSelf(-(second ?? 0), -third);
    }
  }
  return matrix;
}
