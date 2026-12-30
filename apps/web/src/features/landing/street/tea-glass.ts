import { glassSea } from "./film/street-places.ts";
import { dot, moved, oval, shape, stroke } from "./film/drawing.ts";

export type GlassShape = "wide" | "tall";

export const glassRims = { wide: 34, tall: -90 } as const satisfies Readonly<
  Record<GlassShape, number>
>;

export function teaGlass(shapeOfGlass: GlassShape): string {
  return drawGlass({
    rim: glassRims[shapeOfGlass],
    surface: teaSurface(),
    idPrefix: `street-first-glass-${shapeOfGlass}`,
  });
}

export interface GlassOptions {
  readonly rim: number;
  readonly surface: readonly SurfacePoint[];
  readonly idPrefix: string;
}

export type SurfacePoint = readonly [x: number, y: number];

export function drawGlass({ rim, surface, idPrefix }: GlassOptions): string {
  const [left, right] = wallsAt(rim);
  const tall = (glassRims.wide - rim) / (glassRims.wide - glassRims.tall);
  const at = (wide: number, high: number) => +(wide + (high - wide) * tall).toFixed(3);
  const top = at(-12, -170);
  const straw = `M${at(143.4, 153.5)} ${top}L${at(150.4, 159.1)} ${top}L${at(136.6, 134.6)} 181L${at(129.6, 129)} 181Z`;
  const strawShade = `M${at(147.7, 156.9)} ${top}L${at(150.4, 159.1)} ${top}L${at(136.6, 134.6)} 181L${at(133.9, 132.4)} 181Z`;
  const strawLight = `M${at(145, 154.9)} ${at(-9, -168)}L${at(132.4, 131.2)} 168`;
  const thin = at(1, 0.8);
  return `<defs><clipPath id="${idPrefix}-tea"><path data-part="tea" d="${teaPath(surface)}"/></clipPath></defs>
${oval({ x: 100, y: 192.5, wide: 42, high: 2.6 }, "#a3b5d0", 'fill-opacity=".8"')}
${shape(`M${left} ${rim}H${right}L136 180C135 188 130 192 122 192H78C70 192 65 188 64 180Z`, "#d3deed")}
${shape(`M${left + 2.1} ${rim}H${right - 2.1}L133.7 178C132.8 184 128 187 121 187H79C72 187 67.2 184 66.3 178Z`, "#ffffff")}
${shape(`M${right - 8} ${rim}H${right - 2.1}L133.7 178L129 181Z`, "#f1f5fa")}
${shape(straw, "#dbe2ef")}${shape(strawShade, "#c3cfe0")}${stroke(strawLight, "#ffffff", thin)}
<g data-ice="dry"></g>
<g clip-path="url(#${idPrefix}-tea)" class="hit" data-tea=""><rect x="48" y="60" width="104" height="132" fill="#cb6530"/>${shape("M128 60H152V192H110C124 176 131 140 128 60Z", "#b8562a")}${shape(amber, "#e39159")}${shape("M131 80H150V119C141 119 139 134 134.5 136C136 118 134 100 131 80Z", "#d67f47")}${shape(cream, "#fbd5b0")}${shape("M136 80H150V104C143 104 141 109 138 111.5C139 100 138 92 136 80Z", "#f3c194")}
${moved("translate(-3.4 0)", shape(straw, "#ffe7cf", 'fill-opacity=".5"') + stroke(strawLight, "#ffffff", thin, 'stroke-opacity=".5"'))}
${shape("M62 80L69 80L78 187L71 187Z", "#ffffff", 'fill-opacity=".17"')}
<g data-ice="wet"></g><g fill="#ffffff" fill-opacity=".8">${bubbles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g></g>
<path data-part="lip" d="${lipPath(surface)}" fill="#fff0de"/>
${stroke(`M${left + 5} ${rim + 5}L70 172`, "#ffffff", 2.2, 'stroke-opacity=".55"')}${stroke(`M${left + 5} ${rim + 5}L${56 + (glassSea - 46) * 0.082} ${glassSea - 7}`, "#e6ecf5", 2.2)}
${stroke("M75 189.5H119", "#ffffff", 1.4)}
${stroke(`M${left} ${rim}L64 180C65 188 70 192 78 192H122C130 192 135 188 136 180L${right} ${rim}`, "#a9bad3", 0.55)}
${stroke(`M${left} ${rim}H${right}`, "#8fa3c0", 4.2)}${stroke(`M${left + 1.5} ${rim - 0.8}H${right - 26}`, "#c9d5e6", 1.2)}
<g>${drops.map(drawDrop).join("")}</g>`;
}

export function wallsAt(y: number): readonly [left: number, right: number] {
  const inwards = ((y - glassRims.wide) * 12) / 146;
  return [52 + inwards, 148 - inwards];
}

export const surfacePointCount = 61;

export function teaSurface(tilt = 0, waves?: ArrayLike<number>): readonly SurfacePoint[] {
  const [left, right] = wallsAt(glassSea);
  const [start, end] = [left + 2.1, right - 2.1];
  return Array.from({ length: surfacePointCount }, (_, index) => {
    const x = start + ((end - start) * index) / (surfacePointCount - 1);
    const wall = Math.exp(-(x - start) / 1.3) + Math.exp(-(end - x) / 1.3);
    const rough = Math.sin(x * 0.31 + 1.1) * 0.16 + Math.sin(x * 0.83) * 0.06;
    return [x, glassSea + tilt * (x - 100) + (waves?.[index] ?? 0) + rough - wall * 0.9];
  });
}

export function teaPath(surface: readonly SurfacePoint[]): string {
  return `M${surface.map(pointText).join("L")}L133.7 178C132.8 184 128 187 121 187H79C72 187 67.2 184 66.3 178Z`;
}

export function lipPath(surface: readonly SurfacePoint[]): string {
  const under = surface.map(([x, y], index): SurfacePoint => [
    x,
    y + 0.75 + Math.sin(index * 0.37) * 0.16,
  ]);
  return `M${[...surface, ...under.toReversed()].map(pointText).join("L")}Z`;
}

function pointText([x, y]: SurfacePoint): string {
  return `${x.toFixed(2)} ${y.toFixed(3)}`;
}

const cream =
  "M50 80H150V104C141 104 139.5 112.5 134 112.5S128 103.5 122.5 104S115 118.5 108.5 117.5S102.5 105 96.5 105.5S87.5 111.5 82 110.5S74 104 69.5 105S61 111 50 108Z";
const amber =
  "M50 80H150V119C139 119 138 137 131.5 136S125 116 117.5 117S109.5 143 101 141S93.5 118.5 86 119.5S77 133 71.5 131S63 119 50 120Z";

type Drop = readonly [x: number, y: number, size: number];

const bubbles: readonly Drop[] = [
  [61, 101.6, 0.7],
  [63, 100.8, 0.45],
  [110, 100.9, 0.5],
  [111.6, 101.4, 0.32],
  [89, 126, 0.6],
  [91, 131, 0.4],
  [106, 152, 0.7],
];

const drops: readonly Drop[] = [
  [54.6, 47, 1],
  [57.2, 55.5, 0.7],
  [54.8, 63, 1.25],
  [58.6, 70, 0.6],
  [56.4, 77, 0.9],
  [59.4, 85.5, 1.2],
  [57.6, 93, 0.7],
  [62.6, 106, 1.3],
  [60.8, 116, 0.8],
  [66, 124, 1.5],
  [62.8, 133, 1],
  [69.5, 141, 1.1],
  [65.6, 151, 1.6],
  [70, 163, 1],
  [144.6, 50, 0.9],
  [142.2, 90, 1.1],
  [140.6, 103, 1.4],
  [138.4, 112, 0.8],
  [137.4, 126, 1.5],
  [131.6, 119, 1],
  [135.4, 141, 1],
  [130, 150, 1.4],
  [133.4, 163, 1.1],
  [92, 158, 1.3],
  [104, 170, 1.7],
  [84, 172, 1],
  [116, 160, 0.9],
  [121, 174, 1.4],
  [98, 146, 0.8],
  [111, 139, 1.1],
];

function drawDrop([x, y, size]: Drop): string {
  return moved(
    `translate(${x} ${y}) scale(${size})`,
    shape(
      "M0 -1.3C.9 -.5 1.2 .2 1.2 .8A1.2 1.2 0 0 1 -1.2 .8C-1.2 .2 -.9 -.5 0 -1.3Z",
      "#ffffff",
      'fill-opacity=".62"',
    ) +
      shape(
        "M1.1 .35C1.3 1.3 .6 2 0 2C-.5 2 -.9 1.7 -1.05 1.35C-.2 1.7 .8 1.3 1.1 .35Z",
        "#a3b5d0",
        'fill-opacity=".75"',
      ) +
      dot(-0.4, 0.2, 0.28, "#ffffff"),
  );
}

export function iceCube(size: number, isWet = false): string {
  const [body, shade, light] = isWet
    ? ["#fde9d2", "#f1bd8c", "#fff7ee"]
    : ["#dbe6f3", "#b9c9df", "#f4f8fc"];
  const half = size / 2;
  const round = size * 0.2;
  const corner = `A${round} ${round} 0 0 1`;
  return `<rect x="${-half}" y="${-half}" width="${size}" height="${size}" rx="${round}" fill="${body}"/>${shape(
    `M${half * 0.42} ${-half}H${half - round}${corner} ${half} ${-half + round}V${half - round}${corner} ${half - round} ${half}H${-half * 0.3}C${half * 0.5} ${half * 0.7} ${half * 0.7} ${-half * 0.2} ${half * 0.42} ${-half}Z`,
    `${shade}`,
  )}${shape(
    `M${-half + round} ${-half}H${half - round}C${half * 0.7} ${-half * 0.62} ${-half * 0.5} ${-half * 0.5} ${-half} ${-half + round * 1.2}${corner} ${-half + round} ${-half}Z`,
    `${light}`,
  )}${stroke(`M${-half * 0.55} ${-half * 0.1}V${half * 0.42}`, "#ffffff", size * 0.075)}${stroke(`M${-half * 0.1} ${half * 0.1}L${half * 0.22} ${half * 0.45}`, "#ffffff", size * 0.045, 'stroke-opacity=".8"')}`;
}
